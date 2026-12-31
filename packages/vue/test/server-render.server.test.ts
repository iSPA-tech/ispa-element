// @vitest-environment node
import { createSSRApp, h, type Component } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'
import * as element from '../src/index'

/** Every component can be drawn on a server, where there is no `document` and no `window`. */
const components = Object.entries(element as Record<string, unknown>).filter(([name, value]) => /^I[A-Z]/.test(name) && typeof value === 'object' && value !== null && ('setup' in value || 'render' in value || '__name' in value)) as Array<[string, Component]>

describe('on a server', () => {
  it('finds the components', () => expect(components.length).toBeGreaterThan(80))
  it.each(components)('%s', async (_name, component) => {
    const app = createSSRApp({ render: () => h(component, { options: [{ value: 1, label: 'One' }], items: [], modelValue: undefined }) })
    app.config.warnHandler = () => {}
    let failure = ''
    try {
      await renderToString(app)
    } catch (error) {
      failure = String(error)
    }
    expect(failure).not.toMatch(/(document|window|navigator|HTMLElement|localStorage|matchMedia|Observer|requestAnimationFrame) is not defined/)
  })
})
