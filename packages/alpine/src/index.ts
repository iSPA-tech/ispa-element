import { guardBusyButtons } from './busy-button.ts'
import { guardSendOnce } from './send-once.ts'
import type { Alpine } from 'alpinejs'
import { ispaAlert } from './alert.ts'
import { confirmDialog, confirmDirective } from './confirm.ts'
import { ispaCollapse } from './collapse.ts'
import { resettable } from './form-reset.ts'
import { formErrorsMagic } from './form-errors.ts'
import { ispaFormSummary } from './form-summary.ts'
import { ispaEmailSuggest } from './email-suggest.ts'
import { ispaDialog } from './dialog.ts'
import { ispaDropdown } from './dropdown.ts'
import { ispaMenu } from './menu.ts'
import { notifyMagic } from './notification.ts'
import { ispaPopconfirm } from './popconfirm.ts'
import { ispaPopover } from './popover.ts'
import { ispaTextEffect } from './text-effect.ts'
import { ispaTable } from './table.ts'
import { ispaTabs } from './tabs.ts'
import { ispaThemeSwitch } from './theme-switch.ts'
import { ispaTimePicker } from './time-picker.ts'
import { ispaTree } from './tree.ts'
import { ispaTextField } from './text-field.ts'
import { ispaTag } from './tag.ts'
import { ispaAvatar } from './avatar.ts'
import { ispaPageSize } from './page-size.ts'
import { ispaAnnouncementPill } from './announcement-pill.ts'
import { showMixed } from './mixed.ts'
import { ispaUpload } from './upload.ts'
import { ispaAutoComplete } from './auto-complete.ts'
import { ispaCascader } from './cascader.ts'
import { ispaDatePicker } from './date-picker.ts'
import { count } from './count.ts'
import { ispaCodeBlock } from './code-block.ts'
import { ispaCopyButton } from './copy-button.ts'
import { ispaMarquee } from './marquee.ts'
import { ispaCarousel } from './carousel.ts'
import { ispaLightbox } from './lightbox.ts'
import { ispaToc } from './toc.ts'
import { ispaBackToTop } from './back-to-top.ts'
import { ispaCountdown } from './countdown.ts'
import { ispaNetworkStatus } from './network-status.ts'
import { ispaButtonDone } from './button-done.ts'
import { ispaCheckboxGroup } from './checkbox-group.ts'
import { ispaReadMore } from './read-more.ts'
import { ispaEditableText } from './editable-text.ts'
import { ispaShareButton } from './share-button.ts'
import { ispaFloatButton } from './float-button.ts'
import { ispaTicker } from './ticker.ts'
import { ispaToggleButton } from './toggle-button.ts'
import { ispaAppDownload } from './app-download.ts'
import { ispaSortableList } from './sortable-list.ts'
import { ispaCalendar } from './calendar.ts'
import { ispaEmbed } from './embed.ts'
import { ispaSaveStatus } from './save-status.ts'
import { ispaQrCode } from './qr-code.ts'
import { ispaPasswordStrength } from './password-strength.ts'
import { ispaCompareSlider } from './compare-slider.ts'
import { ispaReadingProgress } from './reading-progress.ts'
import { ispaStickyHeader } from './sticky-header.ts'
import { ispaSpotlight } from './spotlight.ts'
import { ispaTimeline } from './timeline.ts'
import { ispaBanner } from './banner.ts'
import { ispaActionBar } from './action-bar.ts'
import { ispaOtp } from './otp.ts'
import { ispaColorInput } from './color-input.ts'
import { ispaPlanCompare } from './plan-compare.ts'
import { ispaCommandPalette } from './command-palette.ts'
import { ispaRatingSummary } from './rating-summary.ts'
import { ispaImage } from './image.ts'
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
 * Registers:
 * - directives `x-ispa-reveal`, `x-ispa-count` and `x-ispa-confirm`;
 * - data components `ispaSegmented`, `ispaSwitch`, `ispaAlert`, `ispaToast`, `ispaPricingToggle`, `ispaInputNumber`, `ispaSelect`,
 *   `ispaAutoComplete`, `ispaSlider`, `ispaImage`, `ispaTextEffect`, `ispaCopyButton`, `ispaCodeBlock`, `ispaThemeSwitch`, `ispaMarquee`, `ispaCarousel`, `ispaLightbox`, `ispaToc`, `ispaBackToTop`, `ispaCountdown`, `ispaNetworkStatus`, `ispaReadMore`, `ispaCheckboxGroup`, `ispaButtonDone`, `ispaEditableText`, `ispaShareButton`, `ispaFloatButton`, `ispaTicker`, `ispaToggleButton`, `ispaEmbed`, `ispaSaveStatus`, `ispaQrCode`, `ispaReadingProgress`, `ispaStickyHeader`, `ispaSpotlight`, `ispaTimeline`, `ispaPasswordStrength`, `ispaCompareSlider`, `ispaBanner`, `ispaActionBar`, `ispaOtp`, `ispaColorInput`, `ispaPlanCompare`, `ispaCommandPalette`, `ispaRatingSummary`, `ispaTabs`, `ispaCollapse`, `ispaFormSummary`, `ispaEmailSuggest`, `ispaDropdown`, `ispaMenu`, `ispaPopover`, `ispaPopconfirm`,
 *   `ispaSortableList`, `ispaTextField`, `ispaTag`, `ispaAvatar`, `ispaPageSize`, `ispaAnnouncementPill`,
 *   `ispaCalendar`,
 *   `ispaAppDownload`,
 *   `ispaDialog`, `ispaTable`, `ispaTree`, `ispaDatePicker`, `ispaTimePicker`, `ispaCascader` and `ispaUpload`;
 * - magics `$ispaToast`, `$ispaConfirm` and `$ispaNotify`.
 * It also stops presses of a loading button (`guardBusyButtons`) and the second submit of a form with `send-once` (`guardSendOnce`).
 * The Blade components use all of them. Put `<x-ispa::strings />` in the layout for the texts that JavaScript builds.
 */
export default function IspaAlpine(Alpine: Alpine): void {
  guardBusyButtons()
  guardSendOnce()
  Alpine.directive('ispa-reveal', reveal)
  Alpine.directive('ispa-count', count)
  Alpine.data('ispaImage', ispaImage)
  Alpine.data('ispaTextField', ispaTextField)
  Alpine.data('ispaTag', ispaTag)
  Alpine.data('ispaAvatar', ispaAvatar)
  Alpine.data('ispaPageSize', ispaPageSize)
  Alpine.data('ispaAnnouncementPill', ispaAnnouncementPill)
  Alpine.data('ispaCopyButton', ispaCopyButton)
  Alpine.data('ispaCodeBlock', ispaCodeBlock)
  Alpine.data('ispaThemeSwitch', ispaThemeSwitch)
  Alpine.data('ispaMarquee', ispaMarquee)
  Alpine.data('ispaCarousel', ispaCarousel)
  Alpine.data('ispaLightbox', ispaLightbox)
  Alpine.data('ispaToc', ispaToc)
  Alpine.data('ispaBackToTop', ispaBackToTop)
  Alpine.data('ispaCountdown', ispaCountdown)
  Alpine.data('ispaNetworkStatus', ispaNetworkStatus)
  Alpine.data('ispaReadMore', ispaReadMore)
  Alpine.data('ispaCheckboxGroup', ispaCheckboxGroup)
  Alpine.data('ispaButtonDone', ispaButtonDone)
  Alpine.data('ispaEditableText', ispaEditableText)
  Alpine.data('ispaShareButton', ispaShareButton)
  Alpine.data('ispaFloatButton', ispaFloatButton)
  Alpine.data('ispaTicker', ispaTicker)
  Alpine.data('ispaToggleButton', ispaToggleButton)
  Alpine.data('ispaAppDownload', ispaAppDownload)
  Alpine.data('ispaSortableList', ispaSortableList)
  Alpine.data('ispaCalendar', ispaCalendar)
  Alpine.data('ispaEmbed', ispaEmbed)
  Alpine.data('ispaSaveStatus', ispaSaveStatus)
  Alpine.data('ispaQrCode', ispaQrCode)
  Alpine.data('ispaPasswordStrength', ispaPasswordStrength)
  Alpine.data('ispaCompareSlider', ispaCompareSlider)
  Alpine.data('ispaReadingProgress', ispaReadingProgress)
  Alpine.data('ispaStickyHeader', ispaStickyHeader)
  Alpine.data('ispaSpotlight', ispaSpotlight)
  Alpine.data('ispaTimeline', ispaTimeline)
  Alpine.data('ispaBanner', ispaBanner)
  Alpine.data('ispaActionBar', ispaActionBar)
  Alpine.data('ispaOtp', ispaOtp)
  Alpine.data('ispaColorInput', ispaColorInput)
  Alpine.data('ispaPlanCompare', ispaPlanCompare)
  Alpine.data('ispaCommandPalette', ispaCommandPalette)
  Alpine.data('ispaRatingSummary', ispaRatingSummary)
  Alpine.data('ispaTextEffect', ispaTextEffect)
  Alpine.data('ispaSegmented', ispaSegmented)
  Alpine.data('ispaSwitch', resettable('value', ispaSwitch))
  Alpine.data('ispaAlert', ispaAlert)
  Alpine.data('ispaToast', ispaToast)
  Alpine.data('ispaPricingToggle', ispaPricingToggle)
  Alpine.data('ispaInputNumber', resettable('value', ispaInputNumber))
  Alpine.data('ispaSelect', resettable('model', ispaSelect, false))
  Alpine.data('ispaAutoComplete', resettable('text', ispaAutoComplete))
  Alpine.data('ispaSlider', resettable('value', ispaSlider))
  Alpine.data('ispaTabs', ispaTabs)
  Alpine.data('ispaTable', ispaTable)
  Alpine.data('ispaTree', ispaTree)
  Alpine.data('ispaDatePicker', resettable('model', ispaDatePicker, false))
  Alpine.data('ispaTimePicker', resettable('model', ispaTimePicker, false))
  Alpine.data('ispaCascader', ispaCascader)
  Alpine.data('ispaUpload', ispaUpload)
  Alpine.data('ispaCollapse', ispaCollapse)
  Alpine.data('ispaFormSummary', ispaFormSummary)
  Alpine.data('ispaEmailSuggest', ispaEmailSuggest)
  Alpine.data('ispaDropdown', ispaDropdown)
  Alpine.data('ispaMenu', ispaMenu)
  Alpine.data('ispaPopover', ispaPopover)
  Alpine.data('ispaPopconfirm', ispaPopconfirm)
  Alpine.data('ispaDialog', ispaDialog)
  Alpine.directive('ispa-confirm', confirmDirective)
  Alpine.magic('ispaConfirm', () => confirmDialog)
  Alpine.magic('ispaNotify', () => notifyMagic)
  Alpine.magic('ispaToast', () => magicToast)
  Alpine.magic('ispaErrors', formErrorsMagic)
  Alpine.magic('ispaMixed', () => showMixed)
}

export { IspaAlpine }
export { ispaAlert } from './alert.ts'
export { ispaAutoComplete } from './auto-complete.ts'
export { showFormErrors, type FormErrors, type FormErrorsOptions, type FormErrorsResult } from './form-errors.ts'
export { confirmDialog, confirmDirective } from './confirm.ts'
export { ispaCollapse } from './collapse.ts'
export { ispaFormSummary } from './form-summary.ts'
export { ispaEmailSuggest, type EmailSuggestOptions } from './email-suggest.ts'
export { ispaDialog } from './dialog.ts'
export { ispaDropdown } from './dropdown.ts'
export { ispaMenu } from './menu.ts'
export { notify, notifyMagic } from './notification.ts'
export { ispaPopconfirm } from './popconfirm.ts'
export { ispaPopover } from './popover.ts'
export { ispaTable } from './table.ts'
export { ispaTextEffect, type TextEffectOptions } from './text-effect.ts'
export { ispaTabs } from './tabs.ts'
export { ispaCascader } from './cascader.ts'
export { ispaDatePicker } from './date-picker.ts'
export { ispaTimePicker } from './time-picker.ts'
export { ispaTree } from './tree.ts'
export { ispaUpload } from './upload.ts'
export { ispaCopyButton, type CopyButtonOptions } from './copy-button.ts'
export { ispaCodeBlock, type CodeBlockOptions } from './code-block.ts'
export { ispaThemeSwitch } from './theme-switch.ts'
export { ispaMarquee } from './marquee.ts'
export { ispaLightbox } from './lightbox.ts'
export { ispaToc } from './toc.ts'
export { ispaBackToTop, type BackToTopOptions } from './back-to-top.ts'
export { ispaCountdown, type CountdownOptions } from './countdown.ts'
export { ispaNetworkStatus } from './network-status.ts'
export { ispaButtonDone, type ButtonDoneOptions } from './button-done.ts'
export { ispaCheckboxGroup, type CheckboxGroupOptions } from './checkbox-group.ts'
export { ispaReadMore, type ReadMoreOptions } from './read-more.ts'
export { ispaEditableText, type EditableTextOptions } from './editable-text.ts'
export { ispaShareButton, type ShareButtonOptions } from './share-button.ts'
export { ispaFloatButton, type FloatButtonOptions } from './float-button.ts'
export { ispaTicker, type TickerOptions } from './ticker.ts'
export { ispaToggleButton, type ToggleButtonOptions, type ToggleButtonState } from './toggle-button.ts'
export { ispaSortableList, type SortableListOptions } from './sortable-list.ts'
export { ispaCalendar } from './calendar.ts'
export { ispaAppDownload } from './app-download.ts'
export { ispaEmbed } from './embed.ts'
export { ispaSaveStatus, type SaveStatusOptions } from './save-status.ts'
export { ispaQrCode, type QrCodeOptions } from './qr-code.ts'
export { ispaPasswordStrength, type PasswordStrengthOptions } from './password-strength.ts'
export { ispaCompareSlider, type CompareSliderOptions } from './compare-slider.ts'
export { ispaReadingProgress, type ReadingProgressOptions } from './reading-progress.ts'
export { ispaTimeline } from './timeline.ts'
export { ispaStickyHeader, type StickyHeaderOptions } from './sticky-header.ts'
export { ispaBanner, type BannerOptions } from './banner.ts'
export { ispaRatingSummary, type RatingSummaryOptions } from './rating-summary.ts'
export { ispaCommandPalette, type CommandPaletteOptions } from './command-palette.ts'
export { ispaPlanCompare, type PlanCompareOptions } from './plan-compare.ts'
export { ispaOtp, type OtpOptions } from './otp.ts'
export { ispaColorInput, type ColorInputOptions } from './color-input.ts'
export { ispaActionBar, type ActionBarOptions, type ActionBarDetail } from './action-bar.ts'
export { ispaCarousel, type CarouselOptions as AlpineCarouselOptions } from './carousel.ts'
export { ispaImage } from './image.ts'
export { ispaInputNumber } from './input-number.ts'
export { ispaSelect } from './select.ts'
export { ispaSlider } from './slider.ts'
export { renderOdometer } from './odometer.ts'
export { ispaPricingToggle, type PricingToggleOptions } from './pricing-toggle.ts'
export { ispaSegmented, type SegmentedOptions } from './segmented.ts'
export { ispaSwitch, type SwitchOptions } from './switch.ts'
export { ispaToast, toast, toastQueue, type ToastApi, type ToastConfig, type ToastMethod } from './toast.ts'
