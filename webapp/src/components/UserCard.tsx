import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { UserStats } from '../utils/stats';

interface Props {
  user: UserStats;
  rank: number;
  totalMessages: number;
}

const RANK_MEDALS = ['🥇', '🥈', '🥉'];

export default function UserCard({ user, rank, totalMessages }: Props) {
  const pct = ((user.messageCount / totalMessages) * 100).toFixed(1);
  const peakHour = user.hourlyActivity.indexOf(Math.max(...user.hourlyActivity));
  const peakLabel = (() => {
    const h = peakHour % 12 || 12;
    return `${h}:00 ${peakHour < 12 ? 'AM' : 'PM'}`;
  })();

  const truncated = user.longestMessage.length > 120
    ? user.longestMessage.slice(0, 120) + '…'
    : user.longestMessage;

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
            {rank < 3 && <span className="text-base">{RANK_MEDALS[rank]}</span>}
          </div>
          <p className="text-gray-400 text-xs">{user.messageCount.toLocaleString()} messages · {pct}% of chat</p>
        </div>
      </div>

      {/* Stat pills */}
      <div className="grid grid-cols-2 gap-2 text-sm">
        <Stat label="Avg length" value={`${user.avgMessageLength} chars`} />
        <Stat label="Peak hour" value={peakLabel} />
        <Stat label="Reactions rcvd" value={user.reactionsReceived.toLocaleString()} />
        <Stat label="Attachments" value={user.attachmentCount.toLocaleString()} />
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

      {/* Longest message */}
      {user.longestMessage && (
        <div>
          <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Longest Message</p>
          <p className="text-gray-300 text-xs italic leading-relaxed bg-gray-700/50 rounded-lg p-2">
            "{truncated}"
          </p>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-gray-700/50 rounded-lg px-3 py-2">
      <p className="text-gray-400 text-xs">{label}</p>
      <p className="text-white text-sm font-medium">{value}</p>
    </div>
  );
}
