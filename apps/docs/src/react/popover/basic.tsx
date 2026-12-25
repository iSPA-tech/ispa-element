import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/input.css'
import '@ispa-tech/element-css/popover.css'
import { IButton, IInput, IPopover } from '@ispa-tech/element-react'
import { useState } from 'react'

export default function PopoverBasic() {
  const [open, setOpen] = useState(false)
  return (
    <div className="space-y-6 p-6">
      <section className="space-y-2" aria-labelledby="popover-basic">
        <h2 id="popover-basic" className="text-sm font-semibold">Hover, click and focus</h2>
        <div className="flex flex-wrap items-center gap-3 pt-16">
          <IPopover title="Columns" placement="bottomLeft" content={<p>Choose which columns the table shows.</p>}>
            <IButton size="sm">Hover</IButton>
          </IPopover>
          <IPopover
            open={open}
            onOpenChange={setOpen}
            trigger="click"
            title="Filters"
            placement="bottomLeft"
            content={
              <div className="space-y-2">
                <p>Only posts that are published.</p>
                <IButton size="xs" onClick={() => setOpen(false)}>Close</IButton>
              </div>
            }
          >
            <IButton size="sm">Click</IButton>
          </IPopover>
          <IPopover trigger="focus" placement="bottomLeft" content="Shown while the field has the focus.">
            <IInput className="w-48" placeholder="Focus me" aria-label="Focus me" />
          </IPopover>
          <span className="text-sm text-ink-muted" data-testid="state">{open ? 'open' : 'closed'}</span>
        </div>
      </section>
    </div>
  )
}
