import { guardBusySubmit } from '@ispa-tech/element-core'
import { blockInactive, countCharacters, growTextarea, keepFocus, onAvatarError, onDismiss, onFieldButton, onStep, onToggle } from './clicks.ts'
import { hasCommands, onCommand } from './commands.ts'
import { IspaCopyButton } from './copy-button.ts'
import { IspaCount } from './count.ts'
import { IspaCountdown } from './countdown.ts'
import { IspaDialog } from './dialog.ts'
import { IspaEditableText } from './editable-text.ts'
import { IspaForm } from './form.ts'
import { IspaLightbox } from './lightbox.ts'
import { IspaPicker } from './picker.ts'
import { IspaPopconfirm } from './popconfirm.ts'
import { IspaPopover } from './popover.ts'
import { IspaQrCode } from './qr-code.ts'
import { IspaReadMore } from './read-more.ts'
import { IspaSegmented } from './segmented.ts'
import { IspaSelect } from './select.ts'
import { IspaSlider } from './slider.ts'
import { IspaTable } from './table.ts'
import { IspaTabs } from './tabs.ts'
import { IspaTimeline } from './timeline.ts'
import { IspaTooltip } from './tooltip.ts'
import { IspaTree } from './tree.ts'

const TAGS = {
  'ispa-copy-button': IspaCopyButton,
  'ispa-count': IspaCount,
  'ispa-countdown': IspaCountdown,
  'ispa-dialog': IspaDialog,
  'ispa-editable-text': IspaEditableText,
  'ispa-form': IspaForm,
  'ispa-lightbox': IspaLightbox,
  'ispa-picker': IspaPicker,
  'ispa-popconfirm': IspaPopconfirm,
  'ispa-popover': IspaPopover,
  'ispa-qr-code': IspaQrCode,
  'ispa-read-more': IspaReadMore,
  'ispa-segmented': IspaSegmented,
  'ispa-select': IspaSelect,
  'ispa-slider': IspaSlider,
  'ispa-table': IspaTable,
  'ispa-tabs': IspaTabs,
  'ispa-timeline': IspaTimeline,
  'ispa-tooltip': IspaTooltip,
  'ispa-tree': IspaTree,
}

// The file starts by itself, once: a page may load it twice (two sections of a theme, a page transition). On a server it does nothing.
if (typeof customElements !== 'undefined' && !customElements.get('ispa-dialog')) {
  document.addEventListener('click', blockInactive, true)
  guardBusySubmit(document)
  document.addEventListener('click', onDismiss)
  document.addEventListener('mousedown', keepFocus)
  document.addEventListener('click', onFieldButton)
  document.addEventListener('click', onStep)
  document.addEventListener('click', onToggle)
  document.addEventListener('input', countCharacters)
  // An error does not bubble, but it passes here on its way down. The pictures that failed before this script ran are looked up once.
  document.addEventListener('error', onAvatarError, true)
  for (const image of document.querySelectorAll<HTMLImageElement>('.ispa-avatar__image')) if (image.complete && !image.naturalWidth) image.hidden = true
  if (!globalThis.CSS?.supports('field-sizing', 'content')) document.addEventListener('input', growTextarea)
  if (!hasCommands()) document.addEventListener('click', onCommand)
  for (const [name, tag] of Object.entries(TAGS)) customElements.define(name, tag)
}
