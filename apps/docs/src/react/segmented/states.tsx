import '@ispa-tech/element-css/segmented.css'
import { ISegmented } from '@ispa-tech/element-react'

const options = [
  { label: 'List', value: 'list' },
  { label: 'Board', value: 'board' },
  { label: 'Calendar', value: 'calendar', disabled: true },
]

// Inline styles only: the gate also shows this page without Tailwind.
export default function SegmentedStates() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 16, padding: 24 }}>
      <ISegmented value="board" options={options} aria-label="View" data-gate-target />
      <ISegmented value="list" options={options} size="sm" aria-label="Small view" data-gate-target />
      <ISegmented value="list" options={options} disabled aria-label="Locked view" data-gate-target />
    </div>
  )
}
