import { Analytics } from '../../api/types';
import { Bars, Card, PageHeader, Progress, Query, Stat } from '../../components/ui';
import { useGet } from '../../hooks/useApi';
import { DAY_SHORT, fmtShortDate } from '../../utils/format';

export default function AnalyticsPage() {
  const q = useGet<Analytics>('/student/analytics');
  return (
    <>
      <PageHeader title="Tahlil" subtitle="O'qish jarayoningiz statistikasi" />
      <Query q={q}>
        {(d) => (
          <>
            <div className="grid">
              <Stat label="Tugatilgan darslar ulushi" value={`${d.completionRate}%`} icon="review" tone="success" />
              <Stat label="Jami soat" value={d.totalHours} icon="clock" tone="info" />
              <Stat label="Tugatilgan darslar soni" value={d.lessonsCompleted} icon="lessons" tone="violet" />
              <Stat label="O'rtacha ball" value={d.avgScore ?? '-'} icon="star" tone="warning" />
            </div>
            <div className="grid-2">
              <Card title="Shu hafta o'qish soatlari">
                <Bars items={d.weeklyHours.map((w) => ({ label: DAY_SHORT[w.day] ?? w.day, value: w.hours }))} />
              </Card>
              <Card title="Haftalik XP">
                <Bars items={d.xpByWeek.map((w) => ({ label: fmtShortDate(`${w.week}T00:00:00+05:00`), value: w.xp }))} />
              </Card>
            </div>
            <Card title="Yo'nalishlar bo'yicha progress">
              {d.skills.map((s) => (
                <div key={s.name}>
                  <div className="toolbar" style={{ justifyContent: 'space-between', marginBottom: 0 }}>
                    <span>{s.name}</span>
                    <span className="muted">{s.percent}%</span>
                  </div>
                  <Progress value={s.percent} />
                </div>
              ))}
            </Card>
          </>
        )}
      </Query>
    </>
  );
}
