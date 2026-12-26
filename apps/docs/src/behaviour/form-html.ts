import '@ispa-tech/element-html'
import '@ispa-tech/element-css/button.css'

export default function mount(target: HTMLElement): void {
  target.innerHTML = `
    <form action="/behaviour-sent" target="sink">
      <input name="title" aria-label="Title">
      <button type="submit" class="ispa-button">Draft</button>
      <button type="submit" class="ispa-button" id="publish">Publish</button>
    </form>
    <button type="button" id="start">Start loading</button>
    <button type="button" id="stop">Stop loading</button>`
  const publish = target.querySelector('#publish')!
  const setLoading = (on: boolean) => {
    for (const name of ['aria-busy', 'aria-disabled']) {
      if (on) publish.setAttribute(name, 'true')
      else publish.removeAttribute(name)
    }
  }
  publish.addEventListener('click', () => setLoading(true))
  target.querySelector('#start')!.addEventListener('click', () => setLoading(true))
  target.querySelector('#stop')!.addEventListener('click', () => setLoading(false))
}
