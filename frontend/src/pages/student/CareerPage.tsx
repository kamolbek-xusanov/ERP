import { CareerVideo } from '../../api/types';
import { Card, Empty, PageHeader, Query } from '../../components/ui';
import { useGet } from '../../hooks/useApi';

export default function CareerPage() {
  const q = useGet<CareerVideo[]>('/career-videos');
  return (
    <>
      <PageHeader title="Karyera videolari" subtitle="Ish topish va suhbatga tayyorlanish haqida" />
      <Query q={q}>
        {(items) =>
          items.length === 0 ? (
            <Empty />
          ) : (
            <div className="grid-2">
              {items.map((v) => (
                <Card key={v.id} title={v.title}>
                  <p className="muted">
                    {v.topic}, <span>{`${v.durationMin} daqiqa`}</span>
                  </p>
                  <p>{v.description}</p>
                  <a className="btn btn-secondary btn-sm" href={v.url} target="_blank" rel="noreferrer">
                    Videoni ochish
                  </a>
                </Card>
              ))}
            </div>
          )
        }
      </Query>
    </>
  );
}
