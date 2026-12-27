// @ts-expect-error The docs app has Alpine without its types.
import Alpine from 'alpinejs'
import IspaAlpine from '../../../../packages/alpine/src/index.ts'

// The attributes that `<x-ispa::button :loading="true">` renders, bound to a value of the page.
export default function mount(target: HTMLElement): void {
  target.innerHTML = `
    <div x-data="{ loading: false }">
      <form action="/behaviour-sent" target="sink">
        <input name="title" aria-label="Title">
        <button type="submit">Draft</button>
        <button type="submit" x-bind:aria-busy="loading ? 'true' : null" x-bind:aria-disabled="loading ? 'true' : null" x-on:click="loading = true">Publish</button>
      </form>
      <button type="button" x-on:click="loading = true">Start loading</button>
      <button type="button" x-on:click="loading = false">Stop loading</button>
    </div>`
  Alpine.plugin(IspaAlpine)
  Alpine.start()
}
