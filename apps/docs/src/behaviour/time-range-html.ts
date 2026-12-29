import '@ispa-tech/element-css/picker.css'
import '@ispa-tech/element-css/time-range-picker.css'

export default function mount(target: HTMLElement): void {
  target.innerHTML = `
    <form action="/behaviour-sent" target="sink">
      <input name="title" aria-label="Title" value="Shift">
      <ispa-picker class="ispa-picker ispa-picker--base ispa-picker--h-base ispa-time-range-picker" auto-swap="false">
        <span class="ispa-picker__field ispa-picker__field--base ispa-picker__field--h-base">
          <input class="ispa-picker__input" type="time" name="from" value="08:00" aria-label="Start time">
          <input class="ispa-picker__input" type="time" name="to" value="17:30" aria-label="End time">
          <span class="ispa-picker__suffix"></span>
        </span>
      </ispa-picker>
      <button type="submit">Save</button>
    </form>`
}
