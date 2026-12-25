import '@ispa-tech/element-css/divider.css'
import { IDivider } from '@ispa-tech/element-react'

// React only: dividers of a fixed width, for the check on a page without Tailwind.
export default function DividerWidths() {
  const style = { width: 320 }
  return (
    <div className="p-6" style={{ fontSize: 16, lineHeight: 1.5, color: 'var(--color-ink)' }}>
      <IDivider style={style} data-gate-target />
      <IDivider style={style} dashed data-gate-target />
      <IDivider style={style} data-gate-target>Or</IDivider>
      <IDivider style={style} orientation="left" data-gate-target>Left</IDivider>
      <IDivider style={style} orientation="right" dashed data-gate-target>Right</IDivider>
      <IDivider type="vertical" data-gate-target />
      <IDivider type="vertical" dashed data-gate-target />
    </div>
  )
}
