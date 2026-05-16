import { UserStats } from '../../utils/stats';

interface Props {
  users: UserStats[];
}

const HOURS = Array.from({ length: 24 }, (_, i) => {
  const h = i % 12 || 12;
  return `${h}${i < 12 ? 'a' : 'p'}`;
});

export default function HourlyHeatmap({ users }: Props) {
  return (
    <div className="bg-gray-800 rounded-xl p-6">
      <h2 className="text-lg font-semibold text-white mb-1">Activity by Hour</h2>
      <p className="text-gray-400 text-sm mb-5">Who's the night owl?</p>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr>
              <th className="text-left text-gray-400 font-normal pr-3 w-20">User</th>
              {HOURS.map(h => (
                <th key={h} className="text-gray-500 font-normal text-center w-7">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.map(u => {
              const max = Math.max(...u.hourlyActivity);
              return (
                <tr key={u.id} className="border-t border-gray-700/50">
                  <td className="py-1.5 pr-3 text-gray-300 font-medium truncate max-w-[80px]">{u.nickname}</td>
                  {u.hourlyActivity.map((count, hour) => {
                    const intensity = max > 0 ? count / max : 0;
                    const bg = intensity === 0
                      ? '#1e1f22'
                      : `${u.color}${Math.round(intensity * 220 + 35).toString(16).padStart(2, '0')}`;
                    return (
                      <td key={hour} title={`${count} messages at ${HOURS[hour]}`}
                        className="w-7 h-7 rounded-sm cursor-default"
                        style={{ backgroundColor: bg }}>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
