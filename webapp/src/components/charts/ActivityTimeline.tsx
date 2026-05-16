import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { UserStats } from '../../utils/stats';

interface Props {
  users: UserStats[];
  monthlyTotals: Record<string, number>;
}

export default function ActivityTimeline({ users, monthlyTotals }: Props) {
  const months = Object.keys(monthlyTotals).sort();

  const data = months.map(month => {
    const point: Record<string, string | number> = { month };
    for (const u of users) {
      point[u.nickname] = u.monthlyActivity[month] ?? 0;
    }
    return point;
  });

  const formatMonth = (m: string) => {
    const [year, mo] = m.split('-');
    return new Date(Number(year), Number(mo) - 1).toLocaleString('default', { month: 'short', year: '2-digit' });
  };

  return (
    <div className="bg-gray-800 rounded-xl p-6">
      <h2 className="text-lg font-semibold text-white mb-4">Messages Over Time</h2>
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={data} margin={{ top: 4, right: 16, bottom: 4, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#3f4147" />
          <XAxis dataKey="month" tickFormatter={formatMonth} tick={{ fill: '#9da2aa', fontSize: 11 }}
            interval="preserveStartEnd" />
          <YAxis tick={{ fill: '#9da2aa', fontSize: 11 }} />
          <Tooltip
            labelFormatter={(m: unknown) => formatMonth(String(m))}
            contentStyle={{ background: '#2b2d31', border: 'none', borderRadius: 8 }}
            labelStyle={{ color: '#dcddde' }}
          />
          <Legend formatter={name => <span style={{ color: '#dcddde' }}>{name}</span>} />
          {users.map(u => (
            <Line key={u.id} type="monotone" dataKey={u.nickname}
              stroke={u.color} strokeWidth={2} dot={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
