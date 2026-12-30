import { SHELVES } from './books.ts'

// The markup of the controls for pages without a framework.
export const number = (name: string, value: string, label: string) =>
  `<span class="ispa-input-number ispa-input-number--base"><span class="ispa-input-number__field ispa-input-number__field--base"><input type="number" class="ispa-input-number__input" name="${name}" value="${value}" aria-label="${label}"></span></span>`
export const switched = (name: string, on: boolean, label: string) =>
  `<span class="ispa-switch ispa-switch--medium ispa-switch--default ispa-switch--alone"><span class="ispa-switch__control ispa-switch__control--medium"><span class="ispa-switch__track ispa-switch__track--medium"></span><span class="ispa-switch__knob ispa-switch__knob--medium"></span><input type="checkbox" role="switch" class="ispa-switch__input" name="${name}" ${on ? 'checked' : ''} aria-label="${label}"></span></span>`
export const slider = (name: string, value: string, label: string) => `<ispa-slider><input type="range" name="${name}" value="${value}" aria-label="${label}"></ispa-slider>`
export const select = (name: string, value: string, label: string) =>
  `<ispa-select class="ispa-select ispa-select--base" searchable><span class="ispa-select__field ispa-select__field--base"><select class="ispa-select__native" name="${name}" aria-label="${label}">${SHELVES.map(
    (one) => `<option value="${one.value}"${one.value === value ? ' selected' : ''}>${one.label}</option>`,
  ).join('')}</select><span class="ispa-select__suffix"></span></span></ispa-select>`
export const date = (name: string, value: string, label: string) =>
  `<ispa-picker class="ispa-picker ispa-picker--base ispa-picker--h-base ispa-date-picker" format="DD/MM/YYYY"><span class="ispa-picker__field ispa-picker__field--base ispa-picker__field--h-base"><input class="ispa-picker__input" type="date" name="${name}" value="${value}" aria-label="${label}"><span class="ispa-picker__suffix"></span></span></ispa-picker>`

/** The button of the form is busy until the answer is in the frame, which is what a page without a framework does itself. */
export function busyWhileSent(form: HTMLFormElement): void {
  const button = form.querySelector('button[type="submit"]')!
  form.addEventListener('submit', () => button.setAttribute('aria-busy', 'true'))
  document.querySelector('iframe')!.addEventListener('load', () => button.removeAttribute('aria-busy'))
}
