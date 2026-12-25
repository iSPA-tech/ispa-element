import '@ispa-tech/element-css/badge.css'
import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/tooltip.css'
import { IBadge, IButton, ITooltip } from '@ispa-tech/element-react'
import { useState } from 'react'

export default function TooltipBasic() {
  const [pinned, setPinned] = useState(false)
  return (
    <div className="space-y-6 p-6">
      <section className="space-y-2" aria-labelledby="tooltip-basic">
        <h2 id="tooltip-basic" className="text-sm font-semibold">Hover or focus</h2>
        <p className="text-sm text-ink-muted">The tooltip adds no element around its trigger. It opens on hover after a short delay and at once on keyboard focus.</p>
        <div className="flex flex-wrap items-center gap-3 pt-8">
          <ITooltip title="Copy the link to this post">
            <IButton size="sm">Copy link</IButton>
          </ITooltip>
          <ITooltip title="Opens below when there is room" placement="bottom">
            <IButton size="sm">Below</IButton>
          </ITooltip>
          <ITooltip placement="right" title={<>Markup works too: <strong>3 of 10</strong> seats used</>}>
            <IButton size="sm" variant="ghost">With markup</IButton>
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
            <IButton size="sm" variant="danger" disabled>Delete the site</IButton>
          </ITooltip>
        </div>
      </section>

      <section className="space-y-2" aria-labelledby="tooltip-open">
        <h2 id="tooltip-open" className="text-sm font-semibold">Controlled</h2>
        <div className="flex flex-wrap items-center gap-3 pt-8">
          <ITooltip open={pinned} onOpenChange={setPinned} title="Pinned from outside">
            <IBadge variant="info">Status</IBadge>
          </ITooltip>
          <IButton size="sm" data-testid="pin" onClick={() => setPinned(!pinned)}>{pinned ? 'Hide the tooltip' : 'Show the tooltip'}</IButton>
        </div>
      </section>
    </div>
  )
}
