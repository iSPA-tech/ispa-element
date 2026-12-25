import '@ispa-tech/element-css/divider.css'
import { IDivider } from '@ispa-tech/element-react'

export default function DividerBasic() {
  return (
    <div className="max-w-xl p-6">
      <p className="text-sm text-ink-muted">A plain line between two blocks.</p>
      <IDivider />
      <p className="text-sm text-ink-muted">Text in the middle.</p>
      <IDivider>Or</IDivider>
      <p className="text-sm text-ink-muted">Text at the left, and a dashed line.</p>
      <IDivider orientation="left">Advanced settings</IDivider>
      <IDivider orientation="right" dashed>End of list</IDivider>
      <p className="text-sm">
        <a className="text-primary-ink underline" href="/?example=tag/basic">Edit</a>
        <IDivider type="vertical" />
        <a className="text-primary-ink underline" href="/?example=tag/basic">Duplicate</a>
        <IDivider type="vertical" />
        <a className="text-primary-ink underline" href="/?example=tag/basic">Archive</a>
      </p>
    </div>
  )
}
