import { useState } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid } from 'recharts';
import { UserStats } from '../../utils/stats';

interface Props {
  users: UserStats[];
}

type View    = 'hour' | 'dow' | 'moy';
type Display = 'heatmap' | 'line';

const HOUR_LABELS = Array.from({ length: 24 }, (_, i) => {
  const h = i % 12 || 12;
  return `${h}${i < 12 ? 'a' : 'p'}`;
});
const DOW_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MOY_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const TIME_VIEWS: { id: View; label: string }[] = [
  { id: 'hour', label: 'Hour of Day' },
  { id: 'dow',  label: 'Day of Week' },
  { id: 'moy',  label: 'Month of Year' },
];

function getData(user: UserStats, view: View): number[] {
  if (view === 'hour') return user.hourlyActivity;
  if (view === 'dow')  return user.dowActivity;
  return user.moyActivity;
}

function getLabels(view: View): string[] {
  if (view === 'hour') return HOUR_LABELS;
  if (view === 'dow')  return DOW_LABELS;
  return MOY_LABELS;
}

export default function ActivityHeatmap({ users }: Props) {
  const [view, setView]       = useState<View>('hour');
  const [display, setDisplay] = useState<Display>('heatmap');
  const [hidden, setHidden]   = useState<Set<string>>(new Set());

  function toggleSeries(key: string) {
    setHidden(prev => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  }

  const realUsers = users.filter(u => !u.isBot);
  const labels = getLabels(view);

  // Normalize each user to % of their own total so shapes are comparable
  const histogramData = labels.map((label, i) => {
    const point: Record<string, string | number> = { label };
    for (const u of realUsers) {
      const data = getData(u, view);
      const total = data.reduce((s, v) => s + v, 0);
      point[u.nickname] = total > 0 ? Math.round((data[i] / total) * 1000) / 10 : 0;
    }
    return point;
  });

  return (
    <div className="bg-gray-800 rounded-xl p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-lg font-semibold text-white">Activity</h2>
          <p className="text-gray-400 text-sm">Who's active when?</p>
        </div>
        <div className="flex items-center gap-3">
          {/* Display toggle */}
          <div className="flex gap-1 bg-gray-700/50 rounded-lg p-1">
            {([['heatmap', 'Heatmap'], ['line', 'Line']] as [Display, string][]).map(([id, label]) => (
              <button key={id} onClick={() => setDisplay(id)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  display === id ? 'bg-gray-600 text-white' : 'text-gray-400 hover:text-white'
                }`}>
                {label}
              </button>
            ))}
          </div>
          {/* Time view tabs */}
          <div className="flex gap-1">
            {TIME_VIEWS.map(v => (
              <button key={v.id} onClick={() => setView(v.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  view === v.id
                    ? 'bg-indigo-600 text-white'
                    : 'text-gray-400 hover:text-white hover:bg-gray-700'
                }`}>
                {v.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {display === 'heatmap' ? (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr>
                <th className="text-left text-gray-400 font-normal pr-3 w-20">User</th>
                {labels.map(l => (
                  <th key={l} className="text-gray-500 font-normal text-center"
                    style={{ minWidth: view === 'moy' ? '40px' : view === 'dow' ? '44px' : '28px' }}>
                    {l}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {realUsers.map(u => {
                const data = getData(u, view);
                const max = Math.max(...data);
                return (
                  <tr key={u.id} className="border-t border-gray-700/50">
                    <td className="py-1.5 pr-3 text-gray-300 font-medium truncate max-w-[80px]">{u.nickname}</td>
                    {data.map((count, i) => {
                      const intensity = max > 0 ? count / max : 0;
                      const bg = intensity === 0
                        ? '#1e1f22'
                        : `${u.color}${Math.round(intensity * 220 + 35).toString(16).padStart(2, '0')}`;
                      return (
                        <td key={i} title={`${u.nickname} — ${labels[i]}: ${count.toLocaleString()}`}
                          className="h-7 rounded-sm cursor-default"
                          style={{ backgroundColor: bg }} />
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : display === 'line' && (
        <>
          <p className="text-gray-500 text-xs mb-3">% of each person's messages — normalized so habits are comparable regardless of volume</p>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={histogramData} margin={{ top: 4, right: 16, bottom: 4, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#3f4147" />
              <XAxis dataKey="label" tick={{ fill: '#9da2aa', fontSize: 11 }} />
              <YAxis tick={{ fill: '#9da2aa', fontSize: 11 }} tickFormatter={v => `${v}%`} />
              <Tooltip
                contentStyle={{ background: '#2b2d31', border: 'none', borderRadius: 8 }}
                labelStyle={{ color: '#dcddde' }}
                formatter={(v: unknown) => [`${v}%`, '']}
                wrapperStyle={{ zIndex: 50 }}
              />
              <Legend
                onClick={data => toggleSeries(data.dataKey as string)}
                formatter={name => (
                  <span style={{ color: hidden.has(name as string) ? '#4b5563' : '#dcddde', cursor: 'pointer' }}>
                    {name}
                  </span>
                )}
              />
              {realUsers.map(u => (
                <Line key={u.id} type="monotone" dataKey={u.nickname}
                  stroke={u.color} strokeWidth={2} dot={false}
                  isAnimationActive={false} hide={hidden.has(u.nickname)} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </>
      )}
    </div>
  );
}
