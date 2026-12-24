import '@ispa-tech/element-css/progress.css'
import '@ispa-tech/element-css/progress-ring.css'
import { IProgress } from '@ispa-tech/element-react'
import { useState } from 'react'
import { DemoButton } from '../demo'

// The ghost look of the Vue button, which `DemoButton` does not have.
const GHOST = 'inline-flex items-center justify-center gap-1.5 font-normal inset-ring transition-all rounded-md expressive:active:scale-[.97] expressive:active:duration-120 expressive:hover:-translate-y-px px-2.5 py-1.5 text-xs bg-transparent text-ink-muted hover:bg-surface-sunken hover:text-ink inset-ring-transparent'

export default function ProgressBasic() {
  const [upload, setUpload] = useState(35)
  return (
    <div className="max-w-xl space-y-6 p-6">
      <section className="space-y-3" aria-labelledby="progress-line">
        <h2 id="progress-line" className="text-sm font-semibold">Line</h2>
        <IProgress data-gate-target percent={upload} aria-label="Upload" data-testid="upload" />
        <IProgress data-gate-target percent={72} size="small" aria-label="Storage used" />
        <IProgress data-gate-target percent={45} status="exception" aria-label="Import" />
        <IProgress data-gate-target percent={60} strokeColor="warning" showInfo={false} aria-label="Quota" />
        <div className="flex flex-wrap gap-2">
          <DemoButton data-testid="more" onClick={() => setUpload((v) => Math.min(100, v + 35))}>Upload more</DemoButton>
          <button type="button" className={GHOST} onClick={() => setUpload(0)}>Start again</button>
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="progress-circle">
        <h2 id="progress-circle" className="text-sm font-semibold">Circle</h2>
        <div className="flex flex-wrap items-center gap-6">
          <IProgress data-gate-target type="circle" percent={upload} aria-label="Upload, as a circle" />
          <IProgress data-gate-target type="circle" percent={100} size="small" aria-label="Backup" />
          <IProgress data-gate-target type="circle" percent={30} size="small" status="exception" aria-label="Sync" />
        </div>
      </section>
    </div>
  )
}
