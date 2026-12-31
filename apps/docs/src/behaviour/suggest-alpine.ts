// @ts-expect-error The docs app has Alpine without its types.
import Alpine from 'alpinejs'
import IspaAlpine from '../../../../packages/alpine/src/index.ts'

/** The email field with a suggestion as the Blade input renders it, and a button under it. */
export default function mount(target: HTMLElement): void {
  target.innerHTML = `
    <div x-data="{ log: '' }">
      <label for="email">Email</label>
      <span class="i-input inline-flex min-w-0 items-stretch align-middle flex-wrap [&>:not([data-part=suggestion])]:h-8 text-sm w-full">
        <span class="relative flex min-w-0 flex-1 items-center px-3" data-part="field"><input id="email" type="email"></span>
        <span class="basis-full" aria-live="polite" data-part="suggestion" data-template="Did you mean {email}?" x-data="ispaEmailSuggest()">
          <span class="block pt-1 text-xs" data-part="suggestion-text" hidden><span data-part="before"></span><button type="button" data-part="apply"></button><span data-part="after"></span></span>
        </span>
      </span>
      <button type="button" class="block" x-on:click="log = 'cancel'">Cancel</button>
      <output data-testid="log" x-text="log"></output>
    </div>`
  Alpine.plugin(IspaAlpine)
  Alpine.start()
}
