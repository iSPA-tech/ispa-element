import { IButton, ICard, IEmpty, IResult, ISkeleton, IStatStrip, IStatTile, ITimeline, ITimelineItem } from '@ispa-tech/element-react'
import { api } from '../api'
import { formatDate, LOW_STOCK, type Activity } from '../domain'
import { useLoader } from '../use-loader'
import { useTitle } from '../use-title'

const COLORS: Record<Activity['kind'], string> = { created: 'green', updated: 'blue', deleted: 'red' }

export function DashboardPage() {
  useTitle('Dashboard')
  const { data, loading, failed, reload } = useLoader('', () => api.dashboard())
  return (
    <>
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <div className="mt-6">
        {loading ? (
          <ICard>
            <ISkeleton lines={6} />
          </ICard>
        ) : failed || !data ? (
          <IResult
            status="error"
            title="The dashboard did not load"
            subTitle="Check the connection and try again."
            extra={
              <IButton variant="primary" onClick={() => void reload()}>
                Retry
              </IButton>
            }
          />
        ) : (
          <div className="space-y-6">
            <IStatStrip cols={4}>
              <IStatTile label="Products" value={data.total} />
              <IStatTile label="Active products" value={data.active} />
              <IStatTile label={`Low stock (under ${LOW_STOCK})`} value={data.lowStock} tone={data.lowStock ? 'warning' : 'default'} />
              <IStatTile label="Stock value" value={data.stockValue} format="currency" currency="USD" compact={false} />
            </IStatStrip>

            <ICard title={<h2 className="text-base font-semibold">Recent activity</h2>}>
              {data.activity.length === 0 ? (
                <IEmpty title="No activity yet" description="Changes to products appear here." />
              ) : (
                <ITimeline aria-label="Recent activity">
                  {data.activity.map((item) => (
                    <ITimelineItem key={item.id} color={COLORS[item.kind]}>
                      <p>{item.text}</p>
                      <p className="text-sm text-ink-muted">{formatDate(item.at)}</p>
                    </ITimelineItem>
                  ))}
                </ITimeline>
              )}
            </ICard>
          </div>
        )}
      </div>
    </>
  )
}
