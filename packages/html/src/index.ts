import { blockInactive, countCharacters, growTextarea, keepFocus, onDismiss, onFieldButton, onStep, onToggle } from './clicks.ts'
import { hasCommands, onCommand } from './commands.ts'
import { IspaCopyButton } from './copy-button.ts'
import { IspaDialog } from './dialog.ts'
import { IspaForm } from './form.ts'
import { IspaPopover } from './popover.ts'
import { IspaReadMore } from './read-more.ts'
import { IspaSegmented } from './segmented.ts'
import { IspaSelect } from './select.ts'
import { IspaSlider } from './slider.ts'
import { IspaTable } from './table.ts'
import { IspaTabs } from './tabs.ts'
import { IspaTooltip } from './tooltip.ts'

const TAGS = {
  'ispa-copy-button': IspaCopyButton,
  'ispa-dialog': IspaDialog,
  'ispa-form': IspaForm,
  'ispa-popover': IspaPopover,
  'ispa-read-more': IspaReadMore,
  'ispa-segmented': IspaSegmented,
  'ispa-select': IspaSelect,
  'ispa-slider': IspaSlider,
  'ispa-table': IspaTable,
  'ispa-tabs': IspaTabs,
  'ispa-tooltip': IspaTooltip,
}

// The file starts by itself, once: a page may load it twice (two sections of a theme, a page transition). On a server it does nothing.
if (typeof customElements !== 'undefined' && !customElements.get('ispa-dialog')) {
  document.addEventListener('click', blockInactive, true)
  document.addEventListener('click', onDismiss)
  document.addEventListener('mousedown', keepFocus)
  document.addEventListener('click', onFieldButton)
  document.addEventListener('click', onStep)
  document.addEventListener('click', onToggle)
  document.addEventListener('input', countCharacters)
  if (!globalThis.CSS?.supports('field-sizing', 'content')) document.addEventListener('input', growTextarea)
  if (!hasCommands()) document.addEventListener('click', onCommand)
  for (const [name, tag] of Object.entries(TAGS)) customElements.define(name, tag)
}
