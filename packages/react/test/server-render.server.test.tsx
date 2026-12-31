// @vitest-environment node
import { createElement, type ComponentType } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import * as element from '../src/index'

/** Every component can be drawn on a server, where there is no `document` and no `window`. */
const components = Object.entries(element as Record<string, unknown>).filter(([name, value]) => /^I[A-Z][a-z]/.test(name) && (typeof value === 'function' || (typeof value === 'object' && value !== null && '$$typeof' in value))) as Array<[string, ComponentType]>

describe('on a server', () => {
  it('finds the components', () => expect(components.length).toBeGreaterThan(50))
  it.each(components)('%s', (_name, component) => {
    let failure = ''
    try {
      renderToString(createElement(component as ComponentType<Record<string, unknown>>, { options: [{ value: 1, label: 'One' }], items: [], columns: [], data: [], open: true }))
    } catch (error) {
      failure = String(error)
    }
    expect(failure).not.toMatch(/(document|window|navigator|HTMLElement|localStorage|matchMedia|Observer|requestAnimationFrame) is not defined/)
  })
})
