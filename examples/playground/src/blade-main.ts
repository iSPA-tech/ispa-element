import IspaAlpine from '@ispa-tech/element-alpine'
// @ts-expect-error alpinejs ships no types
import Alpine from 'alpinejs'
import { keyOf } from './definitions'
import { start } from './frame'
import './blade.css'

type Scope = Record<string, unknown>
declare global {
  /** The Alpine expressions of the examples as functions, from blade-expressions.js. */
  var bladeExpressions: Record<string, (scope: Scope) => unknown>
}

// Alpine makes a function of each expression with `new Function`, which the content security policy of this page forbids, and its own
// build for such a page cannot read all expressions of the Blade components. The expressions are known when the playground is built, so
// scripts/generate.ts has already written them as functions, and this looks them up.
type Extras = { scope?: Scope; params?: unknown[] }
Alpine.setEvaluator((el: Element, expression: string | ((...params: unknown[]) => unknown)) => {
  const magics = {}
  Alpine.injectMagics(magics, el)
  const stack = [magics, ...Alpine.closestDataStack(el)]
  return (receiver: (value: unknown) => void = () => {}, { scope = {}, params = [] }: Extras = {}) => {
    const all = Alpine.mergeProxies([scope, ...stack]) as Scope
    const run = typeof expression === 'string' ? bladeExpressions[expression.trim()] : () => expression
    if (!run) throw new Error(`This expression was not prepared: ${expression}`)
    let value = run(all)
    if (typeof value === 'function') value = value.apply(all, params)
    if (value instanceof Promise) value.then(receiver)
    else receiver(value)
  }
})

// The HTML that PHP made of each combination when the playground was built.
const files = import.meta.glob<Record<string, string>>('./generated/blade/*.json', { import: 'default' })
const app = document.getElementById('app')!
let latest = 0

Alpine.plugin(IspaAlpine)
Alpine.start()

start('blade', async ({ component, values }) => {
  const turn = ++latest
  const pages = await files[`./generated/blade/${component.id}.json`]()
  // A later choice can be ready first.
  if (turn === latest) app.innerHTML = pages[keyOf(component, values)]
})
