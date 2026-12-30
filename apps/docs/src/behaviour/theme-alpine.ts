// @ts-expect-error The docs app has Alpine without its types.
import Alpine from 'alpinejs'
import { ispaThemeSwitch } from '../../../../packages/alpine/src/theme-switch.ts'

export default function mount(target: HTMLElement) {
  Alpine.data('ispaThemeSwitch', ispaThemeSwitch as never)
  target.innerHTML = `<div x-data="ispaThemeSwitch()" role="radiogroup" aria-label="Theme">${['light', 'dark', 'system']
    .map((value, i) => `<button type="button" role="radio" aria-label="${value[0]!.toUpperCase()}${value.slice(1)}" :aria-checked="choice === '${value}'" @click="choose('${value}', $el)" @keydown="key($event, ${i})">${value}</button>`)
    .join('')}</div>`
  Alpine.start()
}
