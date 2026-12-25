import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/progress-ring.css'
import '@ispa-tech/element-css/progress.css'
import { IButton, IProgress } from '@ispa-tech/element-react'
import { useState } from 'react'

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
          <IButton size="sm" data-testid="more" onClick={() => setUpload((v) => Math.min(100, v + 35))}>Upload more</IButton>
          <IButton size="sm" variant="ghost" onClick={() => setUpload(0)}>Start again</IButton>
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
