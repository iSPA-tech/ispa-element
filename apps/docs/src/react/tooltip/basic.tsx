import '@ispa-tech/element-css/tooltip.css'
import '@ispa-tech/element-css/badge.css'
import { IBadge, ITooltip } from '@ispa-tech/element-react'
import { useState } from 'react'
import { DemoButton } from '../demo'

// The other looks of the Vue button: the demo button has no such variants.
const GHOST = 'inline-flex items-center justify-center gap-1.5 font-normal inset-ring transition-all rounded-md px-2.5 py-1.5 text-xs bg-transparent text-ink-muted hover:bg-surface-sunken hover:text-ink inset-ring-transparent expressive:active:scale-[.97] expressive:active:duration-120 expressive:hover:-translate-y-px'
const DISABLED_DANGER = 'inline-flex items-center justify-center gap-1.5 font-normal inset-ring transition-all rounded-md px-2.5 py-1.5 text-xs bg-danger-soft text-danger-ink inset-ring-transparent pointer-events-none select-none opacity-40 cursor-not-allowed!'

export default function TooltipBasic() {
  const [pinned, setPinned] = useState(false)
  return (
    <div className="space-y-6 p-6">
      <section className="space-y-2" aria-labelledby="tooltip-basic">
        <h2 id="tooltip-basic" className="text-sm font-semibold">Hover or focus</h2>
        <p className="text-sm text-ink-muted">The tooltip adds no element around its trigger. It opens on hover after a short delay and at once on keyboard focus.</p>
        <div className="flex flex-wrap items-center gap-3 pt-8">
          <ITooltip title="Copy the link to this post">
            <DemoButton>Copy link</DemoButton>
          </ITooltip>
          <ITooltip title="Opens below when there is room" placement="bottom">
            <DemoButton>Below</DemoButton>
          </ITooltip>
          <ITooltip placement="right" title={<>Markup works too: <strong>3 of 10</strong> seats used</>}>
            <button type="button" className={GHOST}>With markup</button>
          </ITooltip>
          <ITooltip title="Shown on a link as well">
            <a className="text-sm text-primary-ink underline" href="/?example=button/variants">A link</a>
          </ITooltip>
        </div>
      </section>

      <section className="space-y-2" aria-labelledby="tooltip-disabled">
        <h2 id="tooltip-disabled" className="text-sm font-semibold">Disabled trigger</h2>
        <p className="text-sm text-ink-muted">A disabled button gets no events, so the tooltip gives it a focusable wrapper: the reason can be read by pointer and by keyboard.</p>
        <div className="pt-8">
          <ITooltip title="Only the site owner can delete the site">
            <button type="button" className={DISABLED_DANGER} disabled>Delete the site</button>
          </ITooltip>
        </div>
      </section>

      <section className="space-y-2" aria-labelledby="tooltip-open">
        <h2 id="tooltip-open" className="text-sm font-semibold">Controlled</h2>
        <div className="flex flex-wrap items-center gap-3 pt-8">
          <ITooltip open={pinned} onOpenChange={setPinned} title="Pinned from outside">
            <IBadge variant="info">Status</IBadge>
          </ITooltip>
          <DemoButton data-testid="pin" onClick={() => setPinned(!pinned)}>{pinned ? 'Hide the tooltip' : 'Show the tooltip'}</DemoButton>
        </div>
      </section>
    </div>
  )
}
