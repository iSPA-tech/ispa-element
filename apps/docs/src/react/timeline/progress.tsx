import '@ispa-tech/element-css/timeline.css'
import '@ispa-tech/element-css/timeline-item.css'
import { ITimeline, ITimelineItem } from '@ispa-tech/element-react'

const steps = [
  { title: 'Kick-off', text: 'We agree on the goal and the people involved.' },
  { title: 'Design', text: 'Pages and flows are drawn and reviewed.' },
  { title: 'Build', text: 'The site is built and filled with content.' },
  { title: 'Launch', text: 'The site goes live and we watch it for a week.' },
]

export default function TimelineProgress() {
  return (
    <div className="p-6">
      <p className="max-w-prose text-sm text-ink-muted">
        With progress the line fills and each item lights up as it passes the middle of the screen. Scroll down to see it. Without the motion switch, with reduced motion, or without JavaScript every item is lit and the line is full.
      </p>
      <div className="h-[70vh]" aria-hidden="true" />
      <ITimeline progress aria-label="Project steps" data-testid="timeline" data-gate-target>
        {steps.map((step, i) => (
          <ITimelineItem key={step.title}>
            <h3 className="font-semibold">{step.title}</h3>
            <p className={i < steps.length - 1 ? 'pb-24 text-ink-muted' : 'text-ink-muted'}>{step.text}</p>
          </ITimelineItem>
        ))}
      </ITimeline>
      <div className="h-[40vh]" aria-hidden="true" />
    </div>
  )
}
