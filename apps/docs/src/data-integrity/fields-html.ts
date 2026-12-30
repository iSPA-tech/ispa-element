import '@ispa-tech/element-css/date-picker.css'
import '@ispa-tech/element-css/picker.css'
import '@ispa-tech/element-css/picker-calendar.css'
import '@ispa-tech/element-css/picker-cell.css'
import '@ispa-tech/element-css/picker-option.css'
import '@ispa-tech/element-css/picker-panel.css'
import '@ispa-tech/element-css/picker-time.css'
import '@ispa-tech/element-css/range-picker.css'
import '@ispa-tech/element-css/time-picker.css'

const locale = new URLSearchParams(location.search).get('locale') ?? 'en-US'
const picker = (look: string, format: string, inputs: string) => `
  <ispa-picker class="ispa-picker ispa-picker--base ispa-picker--h-base ${look}" format="${format}" locale="${locale}">
    <span class="ispa-picker__field ispa-picker__field--base ispa-picker__field--h-base">${inputs}<span class="ispa-picker__suffix"></span></span>
  </ispa-picker><br>`

export default function mount(target: HTMLElement, sent: string): void {
  target.innerHTML = `
    <form action="${sent}" method="post" target="sink" aria-label="Loan">
      <p><button type="submit">Save</button></p>
      <p><label>Title <input name="title" value="Loan"></label></p>
      ${picker('ispa-date-picker', 'DD/MM/YYYY', '<input class="ispa-picker__input" type="date" name="due" value="2026-01-15" aria-label="Due">')}
      ${picker(
        'ispa-range-picker',
        'DD/MM/YYYY HH:mm',
        '<input class="ispa-picker__input" type="datetime-local" name="period" value="2026-01-10T08:00" aria-label="Start date"><input class="ispa-picker__input" type="datetime-local" name="period" value="2026-01-20T17:00" aria-label="End date">',
      )}
      ${picker('ispa-time-picker', 'HH:mm', '<input class="ispa-picker__input" type="time" name="at" value="09:00" aria-label="At">')}
    </form>`
}
