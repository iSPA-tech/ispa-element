// The same page as select-many.vue, in plain HTML: the element draws the tags.
import '@ispa-tech/element-css/select.css'

const select = (size: string, chosen: string[]) => `<ispa-select class="ispa-select ispa-select--${size} w-full"><span class="ispa-select__field ispa-select__field--${size}">
  <select class="ispa-select__native ispa-select__native--${size}" multiple aria-label="Cities">${['Hue', 'Hanoi', 'Da Lat'].map((city) => `<option${chosen.includes(city) ? ' selected' : ''}>${city}</option>`).join('')}</select>
  <span class="ispa-select__suffix"><svg class="ispa-select__arrow" viewBox="0 0 20 20" fill="none" stroke="currentColor" aria-hidden="true"><path d="M5 8l5 5 5-5"/></svg></span>
</span></ispa-select>`

export default function mount(target: HTMLElement): void {
  target.innerHTML = ['xs', 'sm', 'base', 'md', 'lg']
    .map((size) => `<div data-testid="one-${size}">${select(size, ['Hue'])}</div><div data-testid="all-${size}">${select(size, ['Hue', 'Hanoi', 'Da Lat'])}</div>`)
    .join('')
}
