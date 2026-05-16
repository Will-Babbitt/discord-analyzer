import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { UserStats } from '../utils/stats';

interface Props {
  user: UserStats;
  rank: number;
  totalMessages: number;
}

const RANK_MEDALS = ['🥇', '🥈', '🥉'];

function formatDate(iso: string) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('default', { month: 'short', day: 'numeric', year: 'numeric' });
}

function StatPill({ label, value, tooltip }: { label: string; value: string; tooltip?: string }) {
  return (
    <div className={`relative group bg-gray-700/50 rounded-lg px-3 py-2 ${tooltip ? 'cursor-help' : ''}`}>
      <p className="text-gray-400 text-xs">{label}</p>
      <p className="text-white text-sm font-medium">{value}</p>
      {tooltip && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-20 pointer-events-none
          opacity-0 group-hover:opacity-100 transition-opacity duration-150">
          <div className="bg-gray-900 border border-gray-700 text-gray-300 text-xs rounded-lg px-3 py-2
            whitespace-nowrap shadow-xl max-w-[220px] text-center leading-snug">
            {tooltip}
          </div>
          <div className="w-2 h-2 bg-gray-900 border-r border-b border-gray-700 rotate-45
            mx-auto -mt-1" />
        </div>
      )}
    </div>
  );
}

export default function UserCard({ user, rank, totalMessages }: Props) {
  const pct = ((user.messageCount / totalMessages) * 100).toFixed(1);
  const peakHour = user.hourlyActivity.indexOf(Math.max(...user.hourlyActivity));
  const peakLabel = (() => {
    const h = peakHour % 12 || 12;
    return `${h}:00 ${peakHour < 12 ? 'AM' : 'PM'}`;
  })();

  const streakTooltip = user.streakStart && user.streakEnd && user.longestStreak > 1
    ? `${formatDate(user.streakStart)} – ${formatDate(user.streakEnd)}`
    : undefined;

  const bestDayTooltip = user.bestDayDate
    ? formatDate(user.bestDayDate)
    : undefined;

  const vocabTooltip = undefined;

  return (
    <div className="bg-gray-800 rounded-xl p-5 flex flex-col gap-4"
      style={{ borderTop: `3px solid ${user.color}` }}>

      {/* Header */}
      <div className="flex items-center gap-3">
        <img src={user.avatarUrl} alt={user.nickname}
          className="w-10 h-10 rounded-full"
          onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-bold text-white text-base truncate">{user.nickname}</span>
            {!user.isBot && rank < 3 && <span className="text-base">{RANK_MEDALS[rank]}</span>}
          </div>
          <p className="text-gray-400 text-xs">{user.messageCount.toLocaleString()} messages · {pct}% of chat</p>
        </div>
      </div>

      {/* Stat pills */}
      <div className="grid grid-cols-3 gap-2 text-sm">
        <StatPill label="Avg words/msg" value={String(user.avgWordsPerMessage)} />
        <StatPill label="Vocab size"    value={user.vocabSize.toLocaleString()} tooltip={vocabTooltip} />
        <StatPill label="Peak hour"     value={peakLabel} />
        <StatPill label="Night owl"     value={`${user.nightOwlPct}%`}
          tooltip="% of messages sent between 12am and 4am" />
        <StatPill label="Best day"      value={`${user.mostMessagesInDay} msgs`} tooltip={bestDayTooltip} />
        <StatPill label="Longest streak" value={`${user.longestStreak} days`}   tooltip={streakTooltip} />
      </div>

      {/* Top words */}
      <div>
        <p className="text-xs text-gray-400 uppercase tracking-wide mb-2">Top Words</p>
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={user.topWords} layout="vertical" margin={{ top: 0, right: 8, bottom: 0, left: 0 }}>
            <XAxis type="number" hide />
            <YAxis type="category" dataKey="word" width={72}
              tick={{ fill: '#9da2aa', fontSize: 11 }} />
            <Tooltip
              cursor={{ fill: '#ffffff10' }}
              contentStyle={{ background: '#2b2d31', border: 'none', borderRadius: 8 }}
              labelStyle={{ color: '#dcddde' }}
              formatter={(v: unknown) => [Number(v), 'uses']}
            />
            <Bar dataKey="count" radius={[0, 4, 4, 0]}>
              {user.topWords.map((_, i) => (
                <Cell key={i} fill={user.color} fillOpacity={1 - i * 0.05} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Top emojis */}
      {user.topEmojis.length > 0 && (
        <div>
          <p className="text-xs text-gray-400 uppercase tracking-wide mb-2">Top Emojis</p>
          <div className="flex flex-wrap gap-2">
            {user.topEmojis.map(({ emoji, count }) => (
              <div key={emoji}
                className="flex items-center gap-1 bg-gray-700/60 rounded-lg px-2 py-1">
                <span className="text-base leading-none">{emoji}</span>
                <span className="text-gray-300 text-xs">{count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Footer stats */}
      <div className="flex gap-4 text-xs text-gray-500">
        {user.reactionsReceived > 0 && (
          <span>{user.reactionsReceived.toLocaleString()} reactions received</span>
        )}
        {user.totalEmojis > 0 && (
          <span>{user.totalEmojis.toLocaleString()} emojis sent</span>
        )}
      </div>
    </div>
  );
}
