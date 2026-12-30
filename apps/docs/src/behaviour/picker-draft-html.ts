import '@ispa-tech/element-html/base.css'
import '@ispa-tech/element-css/date-picker.css'
import '@ispa-tech/element-css/picker.css'
import '@ispa-tech/element-css/picker-calendar.css'
import '@ispa-tech/element-css/picker-cell.css'
import '@ispa-tech/element-css/picker-option.css'
import '@ispa-tech/element-css/picker-panel.css'
import '@ispa-tech/element-css/picker-time.css'
import '@ispa-tech/element-css/range-picker.css'

const picker = (extra: string, tag: string, inputs: string) => `
  <ispa-picker class="ispa-picker ispa-picker--base ispa-picker--h-base ${extra}" ${tag}>
    <span class="ispa-picker__field ispa-picker__field--base ispa-picker__field--h-base ispa-picker__field--default">${inputs}<span class="ispa-picker__suffix"></span></span>
  </ispa-picker>`

export default function mount(target: HTMLElement): void {
  target.innerHTML = `
    <form action="/behaviour-sent" target="sink">
      <p><button type="submit">Save</button> <button type="reset">Reset</button></p>
      <p>${picker('ispa-date-picker--sized', 'format="DD/MM/YYYY"', '<input class="ispa-picker__input" type="date" name="due" value="2026-01-15" aria-label="Due">')}</p>
      <p>${picker('ispa-range-picker--sized', '', '<input class="ispa-picker__input" type="datetime-local" name="stay" value="2026-01-10T08:00" aria-label="Start date"><input class="ispa-picker__input" type="datetime-local" name="stay" value="2026-01-20T17:00" aria-label="End date">')}</p>
      <p style="margin-top: 28rem">Plain text</p>
    </form>`
}
