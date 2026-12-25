import '@ispa-tech/element-css/read-more.css'
import { IReadMore } from '@ispa-tech/element-react'

// React only: a cut text with no page styles on it, for the check on a page without Tailwind.
export default function ReadMoreLines() {
  return (
    <div className="p-6" style={{ fontSize: 16, lineHeight: 1.5, color: 'var(--color-ink)' }}>
      <IReadMore lines={2} style={{ width: 320 }} data-gate-target>
        The studio opened in 2019 with two treatment rooms and a small team. Today it has five rooms, a shop and a training space for therapists.
      </IReadMore>
    </div>
  )
}
