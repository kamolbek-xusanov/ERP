import { LeaderRow } from '../../api/types';
import { GroupPicker } from '../../components/GroupPicker';
import { Card, Empty, PageHeader, Person, Query, Table } from '../../components/ui';
import { useGet } from '../../hooks/useApi';

function Podium({ rows }: { rows: LeaderRow[] }) {
  return (
    <ol className="podium">
      {rows.slice(0, 3).map((r, i) => (
        <li key={r.studentId} className={`podium-${i + 1} ${r.isMe ? 'is-me' : ''}`}>
          <span className="podium-name">{r.name}</span>
          <span className="podium-xp">{r.xp} XP</span>
          <span className="podium-step">{r.rank}</span>
        </li>
      ))}
    </ol>
  );
}

function Board({ groupId }: { groupId: string }) {
  const q = useGet<LeaderRow[]>(`/student/groups/${groupId}/leaderboard`);
  return (
    <Query q={q}>
      {(rows) =>
        rows.length === 0 ? (
          <Card>
            <Empty />
          </Card>
        ) : (
          <Card>
            {rows.length >= 3 && <Podium rows={rows} />}
            <Table wide head={["O'rin", 'Ism', 'XP', "O'zgarish"]}>
              {rows.map((r) => (
                <tr key={r.studentId} className={r.isMe ? 'row-me' : ''}>
                  <td>{r.rank}</td>
                  <td>
                    <Person name={r.name}>{r.isMe && <span className="muted">(siz)</span>}</Person>
                  </td>
                  <td>{r.xp}</td>
                  <td>{r.delta === 0 ? <span className="muted">0</span> : <span className={`delta ${r.delta > 0 ? 'delta-up' : 'delta-down'}`}>{r.delta > 0 ? `+${r.delta}` : r.delta}</span>}</td>
                </tr>
              ))}
            </Table>
          </Card>
        )
      }
    </Query>
  );
}

export default function LeaderboardPage() {
  return (
    <>
      <PageHeader title="Reyting" subtitle="Guruhingizda kim nechta XP yig'gan" />
      <GroupPicker endpoint="/student/groups">{(id) => <Board groupId={id} />}</GroupPicker>
    </>
  );
}
