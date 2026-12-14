import type { Alpine } from 'alpinejs'
import { ispaAlert } from './alert.ts'
import { ispaAutoComplete } from './auto-complete.ts'
import { count } from './count.ts'
import { ispaInputNumber } from './input-number.ts'
import { ispaPricingToggle } from './pricing-toggle.ts'
import { reveal } from './reveal.ts'
import { ispaSegmented } from './segmented.ts'
import { ispaSelect } from './select.ts'
import { ispaSlider } from './slider.ts'
import { ispaSwitch } from './switch.ts'
import { ispaToast, toast, type ToastApi } from './toast.ts'

// Alpine calls a function that an expression returns. `toast.success()` returns the function that closes its
// toast, so `@click="$ispaToast.success('Saved')"` would open the toast and close it at once. The magic therefore
// returns nothing; give the toast a `key` and call `$ispaToast.destroy(key)` to close it from an expression.
const quiet =
  (method: ToastApi['success']) =>
  (...args: Parameters<ToastApi['success']>): void => {
    method(...args)
  }
const magicToast = {
  success: quiet(toast.success),
  error: quiet(toast.error),
  warning: quiet(toast.warning),
  info: quiet(toast.info),
  loading: quiet(toast.loading),
  destroy: toast.destroy,
}

/**
 * The Alpine plugin: `Alpine.plugin(IspaAlpine)` before `Alpine.start()`.
 * Registers the directives `x-ispa-reveal` and `x-ispa-count`, the data components `ispaSegmented`, `ispaSwitch`,
 * `ispaAlert`, `ispaToast`, `ispaPricingToggle`, `ispaInputNumber`, `ispaSelect`, `ispaAutoComplete` and `ispaSlider` that the Blade components use, and the magic `$ispaToast`.
 */
export default function IspaAlpine(Alpine: Alpine): void {
  Alpine.directive('ispa-reveal', reveal)
  Alpine.directive('ispa-count', count)
  Alpine.data('ispaSegmented', ispaSegmented)
  Alpine.data('ispaSwitch', ispaSwitch)
  Alpine.data('ispaAlert', ispaAlert)
  Alpine.data('ispaToast', ispaToast)
  Alpine.data('ispaPricingToggle', ispaPricingToggle)
  Alpine.data('ispaInputNumber', ispaInputNumber)
  Alpine.data('ispaSelect', ispaSelect)
  Alpine.data('ispaAutoComplete', ispaAutoComplete)
  Alpine.data('ispaSlider', ispaSlider)
  Alpine.magic('ispaToast', () => magicToast)
}

export { IspaAlpine }
export { ispaAlert } from './alert.ts'
export { ispaAutoComplete } from './auto-complete.ts'
export { ispaInputNumber } from './input-number.ts'
export { ispaSelect } from './select.ts'
export { ispaSlider } from './slider.ts'
export { renderOdometer } from './odometer.ts'
export { ispaPricingToggle, type PricingToggleOptions } from './pricing-toggle.ts'
export { ispaSegmented, type SegmentedOptions } from './segmented.ts'
export { ispaSwitch, type SwitchOptions } from './switch.ts'
export { ispaToast, toast, toastQueue, type ToastApi, type ToastConfig, type ToastMethod } from './toast.ts'
