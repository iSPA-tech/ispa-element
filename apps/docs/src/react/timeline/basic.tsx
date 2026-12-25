import '@ispa-tech/element-css/tag.css'
import '@ispa-tech/element-css/timeline.css'
import '@ispa-tech/element-css/timeline-item.css'
import { ITag, ITimeline, ITimelineItem } from '@ispa-tech/element-react'

const events = [
  { title: 'Order created', time: '2026-12-14 08:30', note: 'Placed from the storefront' },
  { title: 'Payment received', time: '2026-12-14 08:41', note: 'Bank transfer, matched by reference' },
  { title: 'Shipped', time: '2026-12-14 15:02', note: 'Handed to the courier' },
]
const steps = [
  { key: 'draft', status: 'pass', color: 'green' },
  { key: 'review', status: 'fail', color: 'red' },
  { key: 'publish', status: 'skip', color: 'gray' },
  { key: 'archive', status: 'other', color: 'blue' },
]

export default function TimelineBasic() {
  return (
    <div className="max-w-xl space-y-6 p-6">
      <section className="space-y-2" aria-labelledby="tl-plain">
        <h2 id="tl-plain" className="text-sm font-semibold">Events, in order</h2>
        <ITimeline data-testid="plain" data-gate-target>
          {events.map((event) => (
            <ITimelineItem key={event.title}>
              <div className="font-medium">{event.title}</div>
              <div className="text-xs text-ink-muted">{event.time}</div>
              <div className="text-xs text-ink-faint">{event.note}</div>
            </ITimelineItem>
          ))}
        </ITimeline>
      </section>

      <section className="space-y-2" aria-labelledby="tl-color">
        <h2 id="tl-color" className="text-sm font-semibold">Dots coloured by status</h2>
        <ITimeline data-testid="colored" data-gate-target>
          {steps.map((step) => (
            <ITimelineItem key={step.key} color={step.color}>
              <span className="font-medium">{step.key}</span>
              <ITag color={step.color} className="ml-2">{step.status}</ITag>
            </ITimelineItem>
          ))}
          <ITimelineItem color="#7c3aed">Custom colour</ITimelineItem>
        </ITimeline>
      </section>
    </div>
  )
}
