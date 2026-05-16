import { DiscordMessage } from '../types/discord';
import { STOPWORDS } from './stopwords';
import { resolveIdentity, UserIdentity, MENTION_PATTERNS, CANONICAL_IDS } from './userMapping';

export interface UserStats {
  id: string;
  nickname: string;
  color: string;
  avatarUrl: string;
  isBot: boolean;
  messageCount: number;
  avgWordsPerMessage: number;
  vocabSize: number;
  topWords: { word: string; count: number }[];
  topEmojis: { emoji: string; count: number }[];
  reactionsReceived: number;
  hourlyActivity: number[];
  monthlyActivity: Record<string, number>;
  dowActivity: number[];        // index 0 (Sun) – 6 (Sat)
  moyActivity: number[];        // index 0 (Jan) – 11 (Dec)
  nightOwlPct: number;
  mostMessagesInDay: number;
  bestDayDate: string;        // ISO date of their highest message day
  longestStreak: number;
  streakStart: string;        // ISO date where the longest streak began
  streakEnd: string;          // ISO date where it ended
  longestWord: string;
  totalEmojis: number;
  attachmentCount: number;
}

// mentionMatrix[speakerCanonicalId][targetId] = count
// targetId is a canonicalId or '@everyone' / '@anyone'
export type MentionMatrix = Record<string, Record<string, number>>;

export interface OverallStats {
  channelName: string;
  guildName: string;
  pingMatrix: MentionMatrix; // subset of mentionMatrix — only actual Discord @pings
  totalMessages: number;
  dateStart: string;
  dateEnd: string;
  users: UserStats[];
  monthlyTotals: Record<string, number>;
  mentionMatrix: MentionMatrix;
}

export interface ChannelMeta {
  channelName: string;
  guildName: string;
}

const CUSTOM_EMOJI_RE = /<a?:(\w+):\d+>/g;
const UNICODE_EMOJI_RE = /\p{Emoji_Presentation}/gu;

function topWords(messages: DiscordMessage[]): { word: string; count: number }[] {
  const freq: Record<string, number> = {};
  for (const msg of messages) {
    const words = msg.content
      .toLowerCase()
      .replace(/https?:\/\/\S+/g, '')
      .replace(/[^a-z0-9'\s]/g, '')
      .split(/\s+/);
    for (const w of words) {
      const clean = w.replace(/^'+|'+$/g, '');
      if (clean.length < 2 || STOPWORDS.has(clean) || /^\d+$/.test(clean)) continue;
      freq[clean] = (freq[clean] ?? 0) + 1;
    }
  }
  return Object.entries(freq)
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);
}

function topEmojis(messages: DiscordMessage[]): { emoji: string; count: number }[] {
  const freq: Record<string, number> = {};
  for (const msg of messages) {
    // Custom Discord emojis: <:name:id> or <a:name:id>
    for (const match of msg.content.matchAll(CUSTOM_EMOJI_RE)) {
      const key = `:${match[1]}:`;
      freq[key] = (freq[key] ?? 0) + 1;
    }
    // Strip custom emojis before scanning for unicode so we don't double-count
    const stripped = msg.content.replace(CUSTOM_EMOJI_RE, '');
    for (const match of stripped.matchAll(UNICODE_EMOJI_RE)) {
      freq[match[0]] = (freq[match[0]] ?? 0) + 1;
    }
  }
  return Object.entries(freq)
    .map(([emoji, count]) => ({ emoji, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);
}

function longestStreakInfo(days: Set<string>): { count: number; start: string; end: string } {
  if (!days.size) return { count: 0, start: '', end: '' };
  const sorted = Array.from(days).sort();
  let best = 1, cur = 1;
  let bestStart = sorted[0], bestEnd = sorted[0], curStart = sorted[0];
  for (let i = 1; i < sorted.length; i++) {
    const diff = (new Date(sorted[i]).getTime() - new Date(sorted[i - 1]).getTime()) / 86400000;
    if (diff === 1) {
      cur++;
      if (cur > best) { best = cur; bestStart = curStart; bestEnd = sorted[i]; }
    } else {
      cur = 1; curStart = sorted[i];
    }
  }
  return { count: best, start: bestStart, end: bestEnd };
}

export function processMessages(messages: DiscordMessage[], meta: ChannelMeta): OverallStats {
  const regular = messages.filter(m => m.type === 'Default' || m.type === 'Reply');

  const byCanonical: Record<string, { identity: UserIdentity; avatarUrl: string; msgs: DiscordMessage[] }> = {};

  for (const msg of regular) {
    const identity = resolveIdentity(msg.author);
    if (!byCanonical[identity.canonicalId]) {
      byCanonical[identity.canonicalId] = {
        identity,
        avatarUrl: msg.author.isBot || msg.author.name.startsWith('Deleted User')
          ? ''
          : msg.author.avatarUrl,
        msgs: [],
      };
    }
    byCanonical[identity.canonicalId].msgs.push(msg);
  }

  const monthlyTotals: Record<string, number> = {};

  const users: UserStats[] = Object.values(byCanonical).map(({ identity, avatarUrl, msgs }) => {
    const hourlyActivity = Array(24).fill(0);
    const dowActivity    = Array(7).fill(0);
    const moyActivity    = Array(12).fill(0);
    const monthlyActivity: Record<string, number> = {};
    const dailyCounts: Record<string, number> = {};
    const activeDays = new Set<string>();
    const vocab = new Set<string>();

    let reactionsReceived = 0;
    let attachmentCount = 0;
    let totalWords = 0;
    let nightOwlMessages = 0;
    let longestWord = '';
    let totalEmojis = 0;

    for (const msg of msgs) {
      for (const r of msg.reactions) reactionsReceived += r.count;
      attachmentCount += msg.attachments.length;

      const date = new Date(msg.timestamp);
      const hour = date.getHours();
      hourlyActivity[hour]++;
      dowActivity[date.getDay()]++;
      moyActivity[date.getMonth()]++;
      if (hour >= 0 && hour < 4) nightOwlMessages++;

      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      monthlyActivity[monthKey] = (monthlyActivity[monthKey] ?? 0) + 1;
      monthlyTotals[monthKey] = (monthlyTotals[monthKey] ?? 0) + 1;

      const dayKey = date.toISOString().slice(0, 10);
      dailyCounts[dayKey] = (dailyCounts[dayKey] ?? 0) + 1;
      activeDays.add(dayKey);

      const words = msg.content
        .toLowerCase()
        .replace(/https?:\/\/\S+/g, '')
        .replace(/[^a-z0-9'\s]/g, '')
        .split(/\s+/)
        .filter(w => w.length > 0);
      totalWords += words.length;
      for (const w of words) {
        vocab.add(w);
        if (w.length > longestWord.length) longestWord = w;
      }

      // Count all emojis (not just top 8)
      for (const _ of msg.content.matchAll(CUSTOM_EMOJI_RE)) totalEmojis++;
      const stripped = msg.content.replace(CUSTOM_EMOJI_RE, '');
      for (const _ of stripped.matchAll(UNICODE_EMOJI_RE)) totalEmojis++;
    }

    const emojis = topEmojis(msgs);
    const streak = longestStreakInfo(activeDays);
    const bestDayEntry = Object.entries(dailyCounts).sort((a, b) => b[1] - a[1])[0];

    return {
      id: identity.canonicalId,
      nickname: identity.displayName,
      color: identity.color,
      avatarUrl,
      isBot: identity.canonicalId === 'bots',
      messageCount: msgs.length,
      dowActivity,
      moyActivity,
      avgWordsPerMessage: msgs.length > 0 ? Math.round((totalWords / msgs.length) * 10) / 10 : 0,
      vocabSize: vocab.size,
      topWords: topWords(msgs),
      topEmojis: emojis,
      totalEmojis,
      reactionsReceived,
      hourlyActivity,
      monthlyActivity,
      nightOwlPct: msgs.length > 0 ? Math.round((nightOwlMessages / msgs.length) * 1000) / 10 : 0,
      mostMessagesInDay: bestDayEntry ? bestDayEntry[1] : 0,
      bestDayDate: bestDayEntry ? bestDayEntry[0] : '',
      longestStreak: streak.count,
      streakStart: streak.start,
      streakEnd: streak.end,
      longestWord,
      attachmentCount,
    };
  });

  users.sort((a, b) => {
    if (a.isBot !== b.isBot) return a.isBot ? 1 : -1;
    return b.messageCount - a.messageCount;
  });

  const idToCanonical: Record<string, string> = {};
  for (const [canonicalId, ids] of Object.entries(CANONICAL_IDS)) {
    for (const id of ids) idToCanonical[id] = canonicalId;
  }

  const mentionMatrix: MentionMatrix = {};
  const pingMatrix: MentionMatrix = {};

  for (const msg of regular) {
    const speaker = resolveIdentity(msg.author);
    if (speaker.canonicalId === 'bots') continue;
    if (!mentionMatrix[speaker.canonicalId]) mentionMatrix[speaker.canonicalId] = {};
    if (!pingMatrix[speaker.canonicalId])   pingMatrix[speaker.canonicalId]   = {};
    const row     = mentionMatrix[speaker.canonicalId];
    const pingRow = pingMatrix[speaker.canonicalId];

    // Collect unique targets per message (all mentions)
    const targets = new Set<string>();
    for (const [canonicalId, pattern] of Object.entries(MENTION_PATTERNS)) {
      if (canonicalId === speaker.canonicalId) continue;
      if (pattern.test(msg.content)) targets.add(canonicalId);
    }
    for (const mention of msg.mentions) {
      const target = idToCanonical[mention.id];
      if (target && target !== speaker.canonicalId) targets.add(target);
    }
    if (/@everyone/i.test(msg.content)) targets.add('@everyone');
    if (/@anyone/i.test(msg.content))   targets.add('@anyone');

    for (const target of targets) row[target] = (row[target] ?? 0) + 1;

    // Track @ping-only targets separately (Discord mentions array + broadcast tags)
    const pingTargets = new Set<string>();
    for (const mention of msg.mentions) {
      const target = idToCanonical[mention.id];
      if (target && target !== speaker.canonicalId) pingTargets.add(target);
    }
    if (/@everyone/i.test(msg.content)) pingTargets.add('@everyone');
    if (/@anyone/i.test(msg.content))   pingTargets.add('@anyone');

    for (const target of pingTargets) pingRow[target] = (pingRow[target] ?? 0) + 1;
  }

  const timestamps = regular.map(m => m.timestamp).sort();

  return {
    channelName: meta.channelName,
    guildName: meta.guildName,
    totalMessages: regular.length,
    dateStart: timestamps[0] ?? '',
    dateEnd: timestamps[timestamps.length - 1] ?? '',
    users,
    monthlyTotals,
    mentionMatrix,
    pingMatrix,
  };
}
