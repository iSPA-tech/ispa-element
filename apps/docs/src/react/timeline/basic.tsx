import '@ispa-tech/element-css/timeline.css'
import '@ispa-tech/element-css/timeline-item.css'
import { ITimeline, ITimelineItem } from '@ispa-tech/element-react'

const events = [
  { title: 'Order created', time: '2026-12-14 08:30', note: 'Placed from the storefront' },
  { title: 'Payment received', time: '2026-12-14 08:41', note: 'Bank transfer, matched by reference' },
  { title: 'Shipped', time: '2026-12-14 15:02', note: 'Handed to the courier' },
]
// The classes of the Vue tag, which has no React version yet.
const steps = [
  { key: 'draft', status: 'pass', color: 'green', tag: 'bg-green-50 text-green-700 border-green-200 dark:bg-green-400/10 dark:text-green-400 dark:border-green-400/20' },
  { key: 'review', status: 'fail', color: 'red', tag: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-400/10 dark:text-red-400 dark:border-red-400/20' },
  { key: 'publish', status: 'skip', color: 'gray', tag: 'bg-surface-sunken text-ink border-border' },
  { key: 'archive', status: 'other', color: 'blue', tag: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-400/10 dark:text-blue-400 dark:border-blue-400/20' },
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
              <span className={`me-2 inline-flex h-[22px] items-center gap-1 rounded-sm border px-[7px] text-xs/5 whitespace-nowrap ${step.tag} ml-2`}>{step.status}</span>
            </ITimelineItem>
          ))}
          <ITimelineItem color="#7c3aed">Custom colour</ITimelineItem>
        </ITimeline>
      </section>
    </div>
  )
}
