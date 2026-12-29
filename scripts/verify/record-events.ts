// Records the events that the scripts of plain HTML and of Alpine really send while their own tests run: which script, which event, and the
// class of the element. An event that a test sends itself has no script of the package on the stack and is left out.
import { afterAll } from 'vitest'
import { appendFileSync } from 'node:fs'

const seen = new Set<string>()
const { dispatchEvent } = EventTarget.prototype
EventTarget.prototype.dispatchEvent = function (event: Event) {
  const frames = (new Error().stack ?? '').split('\n').slice(2).filter((line) => !line.includes('/node_modules/'))
  // The nearest file: a test that presses a button is further up than the script that answers.
  const [nearest = ''] = frames
  if (/\/packages\/(html|alpine|core)\/src\//.test(nearest)) {
    const scripts = [...new Set(frames.flatMap((line) => line.match(/packages\/(?:html|alpine|core)\/src\/[\w./-]+\.ts/) ?? []))]
    const classes = this instanceof Element ? [...(this.closest('[class*="ispa-"]')?.classList ?? [])].map((name) => name.match(/^ispa-([a-z]+(?:-[a-z]+)*)(?=__|--|$)/)?.[1]).filter(Boolean) : []
    seen.add(JSON.stringify({ event: event.type, scripts, classes: [...new Set(classes)] }))
  }
  return dispatchEvent.call(this, event)
}
afterAll(() => {
  if (seen.size) appendFileSync(process.env.ISPA_EVENTS!, `${[...seen].join('\n')}\n`)
})
