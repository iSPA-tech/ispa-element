import { requestClose } from './dialog.ts'

/** `<button commandfor="id" command="show-modal">` for browsers that do not have it yet (Safari before 26.2, Firefox before 144). */
export function onCommand(event: MouseEvent): void {
  const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('button[commandfor]') : null
  if (!button || button.disabled || event.defaultPrevented) return
  const target = document.getElementById(button.getAttribute('commandfor')!)
  if (!target) return
  const command = button.getAttribute('command')?.toLowerCase()
  if (target instanceof HTMLDialogElement) {
    if (command === 'show-modal' && !target.open) target.showModal()
    else if (command === 'close' && target.open) target.close(button.getAttribute('value') ?? undefined)
    else if (command === 'request-close' && target.open) requestClose(target)
  } else if (command === 'toggle-popover') target.togglePopover()
  else if (command === 'show-popover') target.showPopover()
  else if (command === 'hide-popover') target.hidePopover()
}

export const hasCommands = () => 'commandForElement' in HTMLButtonElement.prototype
