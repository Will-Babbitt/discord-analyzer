import { MentionMatrix as MentionMatrixData, UserStats } from '../../utils/stats';

interface Props {
  matrix: MentionMatrixData;
  pingMatrix: MentionMatrixData;
  users: UserStats[];
}

const BROADCAST_COLS = ['@everyone', '@anyone'];

export default function MentionMatrix({ matrix, pingMatrix, users }: Props) {
  const realUsers = users.filter(u => !u.isBot);
  const cols = [...realUsers.map(u => u.id), ...BROADCAST_COLS];

  // Row totals (outgoing mentions per speaker)
  const rowTotals: Record<string, number> = {};
  for (const speaker of realUsers) {
    rowTotals[speaker.id] = cols.reduce((sum, targetId) => {
      if (targetId === speaker.id) return sum;
      return sum + (matrix[speaker.id]?.[targetId] ?? 0);
    }, 0);
  }

  // Column totals (incoming mentions per target)
  const colTotals: Record<string, number> = {};
  for (const col of cols) {
    colTotals[col] = realUsers.reduce((sum, speaker) => {
      if (speaker.id === col) return sum;
      return sum + (matrix[speaker.id]?.[col] ?? 0);
    }, 0);
  }

  // Find global max for intensity scaling (excluding totals)
  let max = 0;
  for (const row of Object.values(matrix)) {
    for (const v of Object.values(row)) if (v > max) max = v;
  }

  function cellBg(speakerId: string, targetId: string, targetColor: string): string {
    if (speakerId === targetId) return '#111214';
    const count = matrix[speakerId]?.[targetId] ?? 0;
    if (count === 0) return '#1e1f22';
    const intensity = Math.pow(count / max, 0.5);
    const alpha = Math.round(intensity * 220 + 35).toString(16).padStart(2, '0');
    return `${targetColor}${alpha}`;
  }

  function colLabel(id: string): { label: string; color: string } {
    if (id === '@everyone') return { label: '@everyone', color: '#7289da' };
    if (id === '@anyone')   return { label: '@anyone',   color: '#7289da' };
    const u = realUsers.find(u => u.id === id);
    return { label: u?.nickname ?? id, color: u?.color ?? '#7289da' };
  }

  return (
    <div className="bg-gray-800 rounded-xl p-6">
      <h2 className="text-lg font-semibold text-white mb-1">Who Talks to Whom</h2>
      <p className="text-gray-400 text-sm mb-5">
        Name/nickname mentions and @pings — row is the speaker, column is who they're referencing.
      </p>
      <div className="overflow-x-auto">
        <table className="text-xs w-full">
          <thead>
            <tr>
              <th className="text-left text-gray-400 font-normal pr-4 pb-2 w-20">↓ says \ about →</th>
              {cols.map(id => {
                const { label, color } = colLabel(id);
                return (
                  <th key={id} className="pb-2 font-medium text-center min-w-[64px]"
                    style={{ color }}>
                    {label}
                  </th>
                );
              })}
              <th className="pb-2 font-medium text-center min-w-[56px] text-gray-500">sent</th>
            </tr>
          </thead>
          <tbody>
            {realUsers.map(speaker => (
              <tr key={speaker.id} className="border-t border-gray-700/40">
                <td className="py-2 pr-4 font-medium" style={{ color: speaker.color }}>
                  {speaker.nickname}
                </td>
                {cols.map(targetId => {
                  const { color } = colLabel(targetId);
                  const count = speaker.id === targetId ? null : (matrix[speaker.id]?.[targetId] ?? 0);
                  const bg = cellBg(speaker.id, targetId, color);
                  return (
                    <td key={targetId}
                      className="text-center py-1 px-1"
                      title={(() => {
                        if (count === null) return undefined;
                        const pings = pingMatrix[speaker.id]?.[targetId] ?? 0;
                        const byName = count - pings;
                        const parts = [];
                        if (pings > 0) parts.push(`${pings} @ping${pings !== 1 ? 's' : ''}`);
                        if (byName > 0) parts.push(`${byName} by name`);
                        return parts.length ? parts.join(', ') : '0';
                      })()}>
                      <div className="rounded-md mx-auto flex items-center justify-center h-8 w-14"
                        style={{ backgroundColor: bg }}>
                        {speaker.id === targetId
                          ? <span className="text-gray-600">—</span>
                          : count
                            ? <span className="text-white font-medium">{count}</span>
                            : <span className="text-gray-600">0</span>
                        }
                      </div>
                    </td>
                  );
                })}
                {/* Row total — outgoing */}
                <td className="text-center py-1 px-1">
                  <div className="rounded-md mx-auto flex items-center justify-center h-8 w-14 bg-gray-700/40">
                    <span className="text-gray-300 font-semibold">{rowTotals[speaker.id]}</span>
                  </div>
                </td>
              </tr>
            ))}

            {/* Column totals — incoming */}
            <tr className="border-t border-gray-600">
              <td className="py-2 pr-4 text-gray-500 font-medium">received</td>
              {cols.map(id => (
                <td key={id} className="text-center py-1 px-1">
                  <div className="rounded-md mx-auto flex items-center justify-center h-8 w-14 bg-gray-700/40">
                    <span className="text-gray-300 font-semibold">{colTotals[id]}</span>
                  </div>
                </td>
              ))}
              <td />
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
