import '@ispa-tech/element-css/usage-meter.css'
import { IUsageMeter, type IUsageMeterSegment } from '@ispa-tech/element-react'

const storage: IUsageMeterSegment[] = [
  { label: 'Photos', value: 18 },
  { label: 'Documents', value: 9, color: 'info' },
  { label: 'Backups', value: 6, color: 'neutral' },
]
const nearly = [
  { label: 'Photos', value: 31 },
  { label: 'Documents', value: 9 },
]
const full = [
  { label: 'Photos', value: 38 },
  { label: 'Documents', value: 15 },
]
const emails = [{ label: 'Sent', value: 12480 }]

export default function UsageMeterBasic() {
  return (
    <div className="grid max-w-xl gap-8 p-6">
      <IUsageMeter data-gate-target segments={storage} max={50} unit="GB" label="Storage" locale="en" data-testid="normal" />
      <IUsageMeter data-gate-target segments={nearly} max={50} unit="GB" label="Storage" locale="en" data-testid="warning" />
      <IUsageMeter data-gate-target segments={full} max={50} unit="GB" label="Storage" locale="en" data-testid="danger" />
      <IUsageMeter data-gate-target segments={emails} max={20000} label="Emails this month" locale="en" warnAt={0.5} data-testid="emails" />
    </div>
  )
}
