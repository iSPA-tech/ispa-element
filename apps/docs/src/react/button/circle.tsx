import '@ispa-tech/element-css/button.css'
import { IButton } from '@ispa-tech/element-react'

const cog = (
  <svg className="ispa-button__icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12,15.5A3.5,3.5 0 0,1 8.5,12A3.5,3.5 0 0,1 12,8.5A3.5,3.5 0 0,1 15.5,12A3.5,3.5 0 0,1 12,15.5M19.43,12.97C19.47,12.65 19.5,12.33 19.5,12C19.5,11.67 19.47,11.34 19.43,11L21.54,9.37C21.73,9.22 21.78,8.95 21.66,8.73L19.66,5.27C19.54,5.05 19.27,4.96 19.05,5.05L16.56,6.05C16.04,5.66 15.5,5.32 14.87,5.07L14.5,2.42C14.46,2.18 14.25,2 14,2H10C9.75,2 9.54,2.18 9.5,2.42L9.13,5.07C8.5,5.32 7.96,5.66 7.44,6.05L4.95,5.05C4.73,4.96 4.46,5.05 4.34,5.27L2.34,8.73C2.21,8.95 2.27,9.22 2.46,9.37L4.57,11C4.53,11.34 4.5,11.67 4.5,12C4.5,12.33 4.53,12.65 4.57,12.97L2.46,14.63C2.27,14.78 2.21,15.05 2.34,15.27L4.34,18.73C4.46,18.95 4.73,19.03 4.95,18.95L7.44,17.94C7.96,18.34 8.5,18.68 9.13,18.93L9.5,21.58C9.54,21.82 9.75,22 10,22H14C14.25,22 14.46,21.82 14.5,21.58L14.87,18.93C15.5,18.67 16.04,18.34 16.56,17.94L19.05,18.95C19.27,19.03 19.54,18.95 19.66,18.73L21.66,15.27C21.78,15.05 21.73,14.78 21.54,14.63L19.43,12.97Z" />
  </svg>
)

export default function ButtonCircle() {
  return (
    <div className="space-y-4 p-6">
      <p className="text-sm text-ink-muted">
        An icon with no text beside it makes a circle, at every size and while it loads. Such a button needs a name of its own. With text it is a pill.
      </p>
      <div className="flex flex-wrap items-center gap-2" data-circles>
        <IButton shape="circle" size="xs" aria-label="Settings xs" icon={cog} />
        <IButton shape="circle" size="sm" aria-label="Settings sm" icon={cog} />
        <IButton shape="circle" aria-label="Settings base" icon={cog} />
        <IButton shape="circle" size="md" aria-label="Settings md" icon={cog} />
        <IButton shape="circle" size="lg" aria-label="Settings lg" icon={cog} />
      </div>
      <div className="flex flex-wrap items-center gap-2" data-circles>
        <IButton shape="circle" variant="primary" aria-label="Primary" icon={cog} />
        <IButton shape="circle" danger aria-label="Remove" icon={cog} />
        <IButton shape="circle" variant="ghost" aria-label="Ghost" icon={cog} />
        <IButton shape="circle" variant="dashed" aria-label="Dashed" icon={cog} />
        <IButton shape="circle" disabled aria-label="Off" icon={cog} />
        <IButton shape="circle" variant="primary" disabled aria-label="Off primary" icon={cog} />
        <IButton shape="circle" href="#circle" aria-label="Link" icon={cog} />
      </div>
      <div className="flex flex-wrap items-center gap-2" data-circles>
        <IButton shape="circle" size="xs" variant="primary" loading aria-label="Busy xs" icon={cog} />
        <IButton shape="circle" size="sm" variant="primary" loading aria-label="Busy sm" icon={cog} />
        <IButton shape="circle" variant="primary" loading aria-label="Busy base" icon={cog} />
        <IButton shape="circle" size="md" variant="primary" loading aria-label="Busy md" icon={cog} />
        <IButton shape="circle" size="lg" variant="primary" loading aria-label="Busy lg" icon={cog} />
      </div>
      <div className="flex flex-wrap items-center gap-2" data-pills>
        <IButton shape="circle" icon={cog}>Settings</IButton>
      </div>
    </div>
  )
}
