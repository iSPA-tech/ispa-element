import { blockInactive, countCharacters, keepFocus, onDismiss, onFieldButton } from './clicks.ts'
import { hasCommands, onCommand } from './commands.ts'
import { IspaCopyButton } from './copy-button.ts'
import { IspaDialog } from './dialog.ts'
import { IspaPopover } from './popover.ts'
import { IspaTooltip } from './tooltip.ts'

// The file starts by itself, once: a page may load it twice (two sections of a theme, a page transition).
if (!customElements.get('ispa-dialog')) {
  document.addEventListener('click', blockInactive, true)
  document.addEventListener('click', onDismiss)
  document.addEventListener('mousedown', keepFocus)
  document.addEventListener('click', onFieldButton)
  document.addEventListener('input', countCharacters)
  if (!hasCommands()) document.addEventListener('click', onCommand)

  customElements.define('ispa-dialog', IspaDialog)
  customElements.define('ispa-popover', IspaPopover)
  customElements.define('ispa-tooltip', IspaTooltip)
  customElements.define('ispa-copy-button', IspaCopyButton)
}
