import { useState } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, ReferenceArea,
} from 'recharts';
import { UserStats } from '../../utils/stats';

interface Props {
  users: UserStats[];
  monthlyTotals: Record<string, number>;
}

interface TooltipProps {
  active?: boolean;
  label?: string;
  payload?: { dataKey: string; value: number; color: string }[];
  formatMonth: (m: string) => string;
  order: string[]; // desired key order
}

function CustomTooltip({ active, label, payload, formatMonth, order }: TooltipProps) {
  if (!active || !payload?.length || !label) return null;

  const byKey = Object.fromEntries(payload.map(p => [p.dataKey, p]));
  const sorted = order.map(k => byKey[k]).filter(Boolean);

  return (
    <div className="bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-xs shadow-xl" style={{ zIndex: 50 }}>
      <p className="text-gray-400 mb-1.5">{formatMonth(label)}</p>
      {sorted.map(entry => (
        <div key={entry.dataKey} className="flex items-center gap-2 py-0.5">
          <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: entry.color }} />
          <span className="text-gray-300">{entry.dataKey}</span>
          <span className="ml-auto pl-4 text-white font-medium">{entry.value}</span>
        </div>
      ))}
    </div>
  );
}

export default function ActivityTimeline({ users, monthlyTotals }: Props) {
  const [selecting, setSelecting] = useState(false);
  const [dragStart, setDragStart] = useState<string>('');
  const [dragEnd, setDragEnd]     = useState<string>('');
  const [filtered, setFiltered]   = useState<{ start: string; end: string } | null>(null);
  const [hidden, setHidden]       = useState<Set<string>>(new Set());

  function toggleSeries(key: string) {
    setHidden(prev => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  }

  const months = Object.keys(monthlyTotals).sort();
  const realUsers = users.filter(u => !u.isBot);

  // Desired tooltip/legend order: Total first, then users by message count
  const order = ['Total', ...realUsers.map(u => u.nickname)];

  const allData = months.map(month => {
    let total = 0;
    const userCounts: Record<string, number> = {};
    for (const u of realUsers) {
      const count = u.monthlyActivity[month] ?? 0;
      userCounts[u.nickname] = count;
      total += count;
    }
    return { month, Total: total, ...userCounts };
  });

  const data = filtered
    ? allData.filter(d => d.month >= filtered.start && d.month <= filtered.end)
    : allData;

  const formatMonth = (m: string) => {
    const [year, mo] = m.split('-');
    return new Date(Number(year), Number(mo) - 1).toLocaleString('default', { month: 'short', year: '2-digit' });
  };

  function onMouseDown(e: { activeLabel?: string | number } | null) {
    if (e?.activeLabel != null) { setDragStart(String(e.activeLabel)); setSelecting(true); }
  }

  function onMouseMove(e: { activeLabel?: string | number } | null) {
    if (selecting && e?.activeLabel != null) setDragEnd(String(e.activeLabel));
  }

  function onMouseUp() {
    if (!selecting) return;
    setSelecting(false);
    if (dragStart && dragEnd && dragStart !== dragEnd) {
      const [start, end] = [dragStart, dragEnd].sort();
      setFiltered({ start, end });
    }
    setDragStart('');
    setDragEnd('');
  }

  return (
    <div className="bg-gray-800 rounded-xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-white">Messages Over Time</h2>
        {filtered ? (
          <button onClick={() => { setFiltered(null); setDragStart(''); setDragEnd(''); }}
            className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors border border-indigo-800 hover:border-indigo-600 px-2.5 py-1 rounded-lg">
            Reset range
          </button>
        ) : (
          <p className="text-gray-500 text-xs">Click and drag to zoom into a range</p>
        )}
      </div>
      <ResponsiveContainer width="100%" height={280}>
        <LineChart
          data={data}
          margin={{ top: 4, right: 16, bottom: 4, left: 0 }}
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          style={{ userSelect: 'none', cursor: selecting ? 'col-resize' : 'crosshair' }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#3f4147" />
          <XAxis dataKey="month" tickFormatter={formatMonth} tick={{ fill: '#9da2aa', fontSize: 11 }}
            interval="preserveStartEnd" />
          <YAxis tick={{ fill: '#9da2aa', fontSize: 11 }} />
          <Tooltip
            content={<CustomTooltip formatMonth={formatMonth} order={order} />}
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
          <Line type="monotone" dataKey="Total"
            stroke="#ffffff" strokeWidth={2} strokeDasharray="4 2"
            dot={false} isAnimationActive={false} hide={hidden.has('Total')} />
          {realUsers.map(u => (
            <Line key={u.id} type="monotone" dataKey={u.nickname}
              stroke={u.color} strokeWidth={2} dot={false} isAnimationActive={false}
              hide={hidden.has(u.nickname)} />
          ))}
          {selecting && dragStart && dragEnd && (
            <ReferenceArea x1={dragStart} x2={dragEnd} fill="#6366f1" fillOpacity={0.15} stroke="#6366f1" strokeOpacity={0.4} />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
