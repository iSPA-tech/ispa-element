export type RatingSummaryOptions = {
  /** The star level that starts as the filter, or `null`. */
  value?: number | null
}

/**
 * `x-data="ispaRatingSummary({ value })"` on the root of a filterable `<x-ispa::rating-summary>`. A row calls
 * `pick(star)`: it becomes the filter, or clears the filter when it already is. The page listens for
 * `ispa-rating-filter` (`detail.value` is the star or `null`) and filters its list; the component filters nothing.
 */
export function ispaRatingSummary(options: RatingSummaryOptions = {}) {
  return {
    selected: options.value ?? (null as number | null),
    pick(this: { $el: HTMLElement; selected: number | null }, star: number) {
      this.selected = this.selected === star ? null : star
      this.$el.dispatchEvent(new CustomEvent('ispa-rating-filter', { detail: { value: this.selected }, bubbles: true }))
    },
  }
}
