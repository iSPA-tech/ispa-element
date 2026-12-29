// @ts-expect-error The docs app has Alpine without its types.
import Alpine from 'alpinejs'
import IspaAlpine from '../../../../packages/alpine/src/index.ts'

// The parts that `<x-ispa::time-range-picker :auto-swap="false">` renders, without its classes.
export default function mount(target: HTMLElement): void {
  const config = JSON.stringify({ range: true, format: 'HH:mm', valueFormat: 'HH:mm', value: ['08:00', '17:30'], autoSwap: false })
  target.innerHTML = `
    <form action="/behaviour-sent" target="sink">
      <input name="title" aria-label="Title" value="Shift">
      <span x-data='ispaTimePicker(${config})'>
        <span data-part="field">
          <input data-part="start" type="text" name="shift[0]" aria-label="Start time">
          <input data-part="end" type="text" name="shift[1]" aria-label="End time">
        </span>
        <span data-part="error" data-label-order="The end is before the start"></span>
        <div id="shift-panel" data-part="panel" role="dialog" hidden><div data-part="time"></div><button type="button" data-part="ok">OK</button></div>
      </span>
      <button type="submit">Save</button>
    </form>`
  Alpine.plugin(IspaAlpine)
  Alpine.start()
}
