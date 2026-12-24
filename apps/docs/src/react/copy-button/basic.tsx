import '@ispa-tech/element-css/copy-button.css'
import { ICopyButton } from '@ispa-tech/element-react'

export default function CopyButtonBasic() {
  return (
    <div className="grid max-w-xl grid-cols-[minmax(0,1fr)] gap-6 p-6">
      <div className="flex items-center justify-between gap-3 rounded-lg bg-surface-sunken p-3">
        <code className="min-w-0 truncate text-sm">sk_live_51Hx9aQ2eZvKG</code>
        <ICopyButton value="sk_live_51Hx9aQ2eZvKG" label="Copy key" data-gate-target />
      </div>
      <div className="flex items-center justify-between gap-3 rounded-lg bg-surface-sunken p-3">
        <code id="install" className="min-w-0 truncate text-sm">npm i @ispa-tech/element-vue</code>
        <ICopyButton target="#install" variant="primary" label="Copy command" data-gate-target />
      </div>
      <div className="flex items-center gap-3">
        <span className="text-sm text-ink-muted">Share link</span>
        <ICopyButton value="https://example.com/share/abc" label="Copy link"><span className="sr-only">Copy link</span></ICopyButton>
      </div>
    </div>
  )
}
