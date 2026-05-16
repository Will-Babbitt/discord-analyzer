import { OverallStats } from '../utils/stats';
import UserCard from './UserCard';
import MessageShare from './charts/MessageShare';
import ActivityTimeline from './charts/ActivityTimeline';
import HourlyHeatmap from './charts/HourlyHeatmap';
import MentionMatrix from './charts/MentionMatrix';

interface Props {
  stats: OverallStats;
  years: string[];
  selectedYear: string;
  onYearChange: (year: string) => void;
  onReset: () => void;
}

export default function Dashboard({ stats, years, selectedYear, onYearChange, onReset }: Props) {
  const start = stats.dateStart
    ? new Date(stats.dateStart).toLocaleDateString('default', { month: 'short', year: 'numeric' })
    : '';
  const end = stats.dateEnd
    ? new Date(stats.dateEnd).toLocaleDateString('default', { month: 'short', year: 'numeric' })
    : '';

  const tabs = ['all', ...years];

  return (
    <div className="min-h-screen p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between mb-5">
        <div>
          <h1 className="text-3xl font-bold text-white">#{stats.channelName}</h1>
          <p className="text-gray-400 mt-1">
            {stats.guildName} · {start}{end && start !== end ? ` – ${end}` : ''} · {stats.totalMessages.toLocaleString()} messages
          </p>
        </div>
        <button onClick={onReset}
          className="text-sm text-gray-400 hover:text-white transition-colors px-3 py-1.5 rounded-lg border border-gray-600 hover:border-gray-400">
          ← Files
        </button>
      </div>

      {/* Year tabs */}
      <div className="flex gap-1 mb-7 flex-wrap">
        {tabs.map(tab => (
          <button
            key={tab}
            onClick={() => onYearChange(tab)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              selectedYear === tab
                ? 'bg-indigo-600 text-white'
                : 'text-gray-400 hover:text-white hover:bg-gray-700'
            }`}
          >
            {tab === 'all' ? 'All Time' : tab}
          </button>
        ))}
      </div>

      {/* Top charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <MessageShare users={stats.users} total={stats.totalMessages} />
        <ActivityTimeline users={stats.users} monthlyTotals={stats.monthlyTotals} />
      </div>

      {/* Heatmap */}
      <div className="mb-6">
        <HourlyHeatmap users={stats.users} />
      </div>

      {/* Mention matrix */}
      <div className="mb-6">
        <MentionMatrix matrix={stats.mentionMatrix} pingMatrix={stats.pingMatrix} users={stats.users} />
      </div>

      {/* Per-user cards */}
      <h2 className="text-xl font-semibold text-white mb-4">Per-User Breakdown</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {stats.users.map((u, i) => (
          <UserCard key={u.id} user={u} rank={i} totalMessages={stats.totalMessages} />
        ))}
      </div>
    </div>
  );
}
