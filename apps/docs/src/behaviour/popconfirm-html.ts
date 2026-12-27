import '@ispa-tech/element-css/popconfirm.css'

// OK lets the press of the submit button through when the promise fulfils, so the form is sent then and only then.
export default function mount(target: HTMLElement): void {
  target.innerHTML = `
    <form action="/behaviour-sent" target="sink">
      <input name="title" aria-label="Title">
      <ispa-popconfirm question="Delete this post?"><button type="submit">Delete</button></ispa-popconfirm>
    </form>
    <ispa-popconfirm question="Remove this post?" danger><button type="button">Remove</button></ispa-popconfirm>
    <p>OK answered: <output>0</output></p>`
  const output = target.querySelector('output')!
  const waiting: { fulfil: () => void; reject: (reason: Error) => void }[] = []
  // Both questions wait: the one in the form, and the destructive one outside it.
  target.addEventListener('ispa:confirm', (event) => {
    output.textContent = String(Number(output.textContent) + 1)
    ;(event as CustomEvent<{ wait: (work: Promise<unknown>) => void }>).detail.wait(new Promise<void>((fulfil, reject) => waiting.push({ fulfil, reject })))
  })
  // The test answers the oldest OK that still waits.
  Object.assign(window, { answerOk: () => waiting.shift()!.fulfil(), rejectOk: () => waiting.shift()!.reject(new Error('Not deleted')) })
}
