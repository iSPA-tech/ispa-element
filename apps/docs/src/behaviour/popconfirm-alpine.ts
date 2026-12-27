// @ts-expect-error The docs app has Alpine without its types.
import Alpine from 'alpinejs'
import IspaAlpine from '../../../../packages/alpine/src/index.ts'

// The markup that `<x-ispa::popconfirm>` renders, written by hand: the plugin without Blade. OK sends the form when the promise fulfils.
export default function mount(target: HTMLElement): void {
  const waiting: { fulfil: () => void; reject: (reason: Error) => void }[] = []
  // The test answers the oldest OK that still waits.
  Object.assign(window, {
    hold: () => new Promise<void>((fulfil, reject) => waiting.push({ fulfil, reject })),
    answerOk: () => waiting.shift()!.fulfil(),
    rejectOk: () => waiting.shift()!.reject(new Error('Not deleted')),
  })
  target.innerHTML = `
    <div x-data="{ oks: 0 }">
      <form action="/behaviour-sent" target="sink">
        <input name="title" aria-label="Title">
        <div x-data="ispaPopconfirm({ open: false, placement: 'top', disabled: false })" x-on:confirm="oks++; $event.detail.wait(hold())">
          <span data-part="trigger"><button type="submit">Delete</button></span>
          <div data-part="panel" id="question" role="dialog" tabindex="-1" aria-labelledby="question-title" style="position: fixed; top: 0; left: 0" hidden>
            <div id="question-title" data-part="title">Delete this post?</div>
            <button type="button" data-part="cancel">Cancel</button>
            <button type="button" data-part="ok">OK</button>
          </div>
        </div>
      </form>
      <div x-data="ispaPopconfirm({ open: false, placement: 'top', disabled: false, danger: true })" x-on:confirm="oks++; $event.detail.wait(hold())">
        <span data-part="trigger"><button type="button">Remove</button></span>
        <div data-part="panel" id="removal" role="dialog" tabindex="-1" aria-labelledby="removal-title" style="position: fixed; top: 0; left: 0" hidden>
          <div id="removal-title" data-part="title">Remove this post?</div>
          <button type="button" data-part="cancel">Cancel</button>
          <button type="button" data-part="ok">OK</button>
        </div>
      </div>
      <p>OK answered: <output x-text="oks">0</output></p>
    </div>`
  Alpine.plugin(IspaAlpine)
  Alpine.start()
}
