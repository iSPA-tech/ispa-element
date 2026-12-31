import path from 'node:path'
import { compile } from '@tailwindcss/node'
import { Scanner } from '@tailwindcss/oxide'
import { expect, it } from 'vitest'
import { ALL_CLASSES } from '../../alpine/src/classes.ts'

// A Laravel application scans two things: the views of the Blade package and `classes.txt` of element-alpine. Classes that stand in
// `packages/blade/src/*.php` reach its CSS only through `resources/views/classes/written-in-php.txt`.
const blade = path.resolve(import.meta.dirname, '../../blade')
const candidates = (base: string) => new Scanner({ sources: [{ base, pattern: '**/*', negated: false }] }).scan()

it('the documented Tailwind setup of a Laravel application has every class of the Blade package', async () => {
  const setup = '@import "tailwindcss" source(none); @import "@ispa-tech/element-tokens"; @import "@ispa-tech/element-tokens/dark-variant.css";'
  const compiler = await compile(setup, { base: path.resolve(import.meta.dirname, '..'), onDependency() {} })
  // Each build adds to the last one, so a class that is missing makes the result longer.
  let css = compiler.build([...candidates(path.join(blade, 'resources/views')), ...ALL_CLASSES])
  const missing = candidates(path.join(blade, 'src')).filter((name) => {
    const next = compiler.build([name])
    const added = next !== css
    css = next
    return added
  })
  expect(missing.sort(), 'add these to resources/views/classes/written-in-php.txt').toEqual([])
})
