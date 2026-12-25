import { globSync, readFileSync } from 'node:fs'
import path from 'node:path'
import * as core from '@ispa-tech/element-core'
import { describe, expect, it } from 'vitest'

// Every class name a recipe can give, so a mistake in copy-ready markup is found: the browser would only show it as a missing style.
const names = new Set<string>()
for (const recipe of Object.values(core).filter((value): value is core.Recipe => typeof value === 'object' && value !== null && 'block' in value && 'variants' in value)) {
  const { block, parts, variants, flags = {} } = recipe
  for (const part of Object.keys(parts)) names.add(`${block}__${part}`)
  names.add(block)
  for (const [name, style] of [...Object.values(variants).flatMap(Object.entries), ...Object.entries(flags)] as Array<[string, core.RecipeStyle]>) {
    names.add(`${block}--${name}`)
    if (typeof style === 'object') for (const part of Object.keys(style.parts ?? {})) names.add(`${block}__${part}--${name}`)
  }
}

// The colour of a switch when it is on: a modifier of the control that only the compiled CSS has.
for (const tone of ['primary', 'secondary', 'success', 'warning', 'danger', 'info']) names.add(`ispa-switch__control--${tone}`)

const root = path.resolve(import.meta.dirname, '../../..')
const files = globSync(['apps/docs/src/html/**/*.html', 'packages/html/demo/**/*.html'], { cwd: root })

describe('the markup of the examples', () => {
  it('is there', () => expect(files.length).toBeGreaterThan(10))

  it.each(files)('%s has only class names that exist', (file) => {
    const page = document.createElement('template')
    page.innerHTML = readFileSync(path.join(root, file), 'utf8')
    const used = [...page.content.querySelectorAll('[class*="ispa-"]')].flatMap((el) => [...el.classList].filter((name) => name.startsWith('ispa-')))
    expect(used.filter((name) => !names.has(name))).toEqual([])
  })

  it.each(files)('%s points at things that are there', (file) => {
    const page = document.createElement('template')
    page.innerHTML = readFileSync(path.join(root, file), 'utf8')
    const ids = [...page.content.querySelectorAll('[id]')].map((el) => el.id)
    expect(ids.length).toBe(new Set(ids).size)
    for (const attribute of ['commandfor', 'popovertarget', 'aria-labelledby', 'aria-describedby', 'for'])
      for (const el of page.content.querySelectorAll(`[${attribute}]`)) for (const id of el.getAttribute(attribute)!.split(' ')) expect(ids, `${attribute}="${id}"`).toContain(id)
  })
})
