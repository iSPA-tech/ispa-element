// A server component. The cards, the figures and the descriptions are HTML when they arrive; only the parts with a state bring a script.
import { IBadge, ICard, IDescriptions, IDivider, IProgress, IStatistic, ISteps, ITabs, ITimeline, ITimelineItem } from '@ispa-tech/element-react'
import { OrderForm } from './order-form'
import { Orders } from './orders'

export default function Page() {
  return (
    <main>
      <h1>Orders</h1>
      <div className="figures">
        <ICard title="Today">
          <IStatistic title="Orders" value={1284} />
        </ICard>
        <ICard title="This month" extra={<IBadge variant="success">On track</IBadge>}>
          <IProgress percent={72} aria-label="Goal of the month" />
        </ICard>
      </div>
      <ISteps current={1} items={[{ title: 'Paid' }, { title: 'Packed' }, { title: 'Sent' }]} aria-label="Order 1042" />
      <IDescriptions bordered column={2} items={[{ label: 'Customer', value: 'An Nguyen' }, { label: 'City', value: 'Hue' }]} />
      <IDivider />
      <ITabs
        aria-label="Order"
        items={[
          { key: 'new', label: 'New order', children: <OrderForm /> },
          { key: 'list', label: 'All orders', children: <Orders /> },
          {
            key: 'history',
            label: 'History',
            children: (
              <ITimeline aria-label="History">
                <ITimelineItem color="success">Payment received</ITimelineItem>
                <ITimelineItem>Packed</ITimelineItem>
              </ITimeline>
            ),
          },
        ]}
      />
    </main>
  )
}
