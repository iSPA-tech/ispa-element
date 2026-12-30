// Records the events that the scripts of plain HTML and of Alpine really send while their own tests run: which script, which event, the
// class of the element, what kind of `detail` it carries (the names in an object, never the values) and whether it can be prevented. An event that a test sends itself has no script of the package on the stack and is left out.
import { afterAll } from 'vitest'
import { appendFileSync } from 'node:fs'

const seen = new Set<string>()
/** `none`, the names in a plain object, or the kind of any other value. */
const shapeOf = (event: Event): string | string[] => {
  const detail = (event as CustomEvent).detail
  if (detail === null || detail === undefined) return 'none'
  if (typeof detail !== 'object') return typeof detail
  return Array.isArray(detail) ? 'list' : Object.getPrototypeOf(detail) === Object.prototype ? Object.keys(detail).sort() : 'object'
}
const { dispatchEvent } = EventTarget.prototype
EventTarget.prototype.dispatchEvent = function (event: Event) {
  const frames = (new Error().stack ?? '').split('\n').slice(2).filter((line) => !line.includes('/node_modules/'))
  // The nearest file: a test that presses a button is further up than the script that answers.
  const [nearest = ''] = frames
  if (/\/packages\/(html|alpine|core)\/src\//.test(nearest)) {
    const scripts = [...new Set(frames.flatMap((line) => line.match(/packages\/(?:html|alpine|core)\/src\/[\w./-]+\.ts/) ?? []))]
    const classes = this instanceof Element ? [...(this.closest('[class*="ispa-"]')?.classList ?? [])].map((name) => name.match(/^ispa-([a-z]+(?:-[a-z]+)*)(?=__|--|$)/)?.[1]).filter(Boolean) : []
    seen.add(JSON.stringify({ event: event.type, scripts, classes: [...new Set(classes)], detail: shapeOf(event), cancelable: event.cancelable }))
  }
  return dispatchEvent.call(this, event)
}
afterAll(() => {
  if (seen.size) appendFileSync(process.env.ISPA_EVENTS!, `${[...seen].join('\n')}\n`)
})
