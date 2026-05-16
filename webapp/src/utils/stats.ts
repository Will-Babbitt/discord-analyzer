import { DiscordMessage } from '../types/discord';
import { STOPWORDS } from './stopwords';
import { resolveIdentity, UserIdentity } from './userMapping';

export interface UserStats {
  id: string;
  nickname: string;
  color: string;
  avatarUrl: string;
  isBot: boolean;
  messageCount: number;
  totalChars: number;
  avgMessageLength: number;
  longestMessage: string;
  topWords: { word: string; count: number }[];
  reactionsReceived: number;
  hourlyActivity: number[];
  monthlyActivity: Record<string, number>;
  attachmentCount: number;
}

export interface OverallStats {
  channelName: string;
  guildName: string;
  totalMessages: number;
  dateStart: string;
  dateEnd: string;
  users: UserStats[];
  monthlyTotals: Record<string, number>;
}

export interface ChannelMeta {
  channelName: string;
  guildName: string;
}

function wordFreq(messages: DiscordMessage[]): { word: string; count: number }[] {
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

export function processMessages(messages: DiscordMessage[], meta: ChannelMeta): OverallStats {
  const regular = messages.filter(m => m.type === 'Default' || m.type === 'Reply');

  // Group messages by canonical user identity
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
    const monthlyActivity: Record<string, number> = {};

    let totalChars = 0;
    let longestMessage = '';
    let reactionsReceived = 0;
    let attachmentCount = 0;

    for (const msg of msgs) {
      totalChars += msg.content.length;
      if (msg.content.length > longestMessage.length) longestMessage = msg.content;
      for (const r of msg.reactions) reactionsReceived += r.count;
      attachmentCount += msg.attachments.length;

      const date = new Date(msg.timestamp);
      hourlyActivity[date.getHours()]++;
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      monthlyActivity[monthKey] = (monthlyActivity[monthKey] ?? 0) + 1;
      monthlyTotals[monthKey] = (monthlyTotals[monthKey] ?? 0) + 1;
    }

    return {
      id: identity.canonicalId,
      nickname: identity.displayName,
      color: identity.color,
      avatarUrl,
      isBot: identity.canonicalId === 'bots',
      messageCount: msgs.length,
      totalChars,
      avgMessageLength: totalChars > 0 ? Math.round(totalChars / msgs.length) : 0,
      longestMessage,
      topWords: wordFreq(msgs),
      reactionsReceived,
      hourlyActivity,
      monthlyActivity,
      attachmentCount,
    };
  });

  // Real users first (sorted by message count), bots last
  users.sort((a, b) => {
    if (a.isBot !== b.isBot) return a.isBot ? 1 : -1;
    return b.messageCount - a.messageCount;
  });

  const timestamps = regular.map(m => m.timestamp).sort();

  return {
    channelName: meta.channelName,
    guildName: meta.guildName,
    totalMessages: regular.length,
    dateStart: timestamps[0] ?? '',
    dateEnd: timestamps[timestamps.length - 1] ?? '',
    users,
    monthlyTotals,
  };
}
