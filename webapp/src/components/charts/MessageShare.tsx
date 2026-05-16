import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { UserStats } from '../../utils/stats';

interface Props {
  users: UserStats[];
  total: number;
}

export default function MessageShare({ users, total }: Props) {
  const data = users.map(u => ({
    name: u.nickname,
    value: u.messageCount,
    color: u.color,
  }));

  return (
    <div className="bg-gray-800 rounded-xl p-6">
      <h2 className="text-lg font-semibold text-white mb-1">Message Share</h2>
      <p className="text-gray-400 text-sm mb-4">{total.toLocaleString()} total messages</p>
      <ResponsiveContainer width="100%" height={280}>
        <PieChart>
          <Pie data={data} cx="50%" cy="50%" innerRadius={70} outerRadius={110}
            paddingAngle={3} dataKey="value">
            {data.map((entry, i) => (
              <Cell key={i} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value: unknown) => {
              const n = Number(value);
              return [`${n.toLocaleString()} (${((n / total) * 100).toFixed(1)}%)`, 'Messages'];
            }}
            contentStyle={{ background: '#2b2d31', border: 'none', borderRadius: 8 }}
            labelStyle={{ color: '#dcddde' }}
          />
          <Legend formatter={name => <span style={{ color: '#dcddde' }}>{name}</span>} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
