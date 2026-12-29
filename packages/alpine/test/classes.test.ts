import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { expect, it } from 'vitest'
import { ALL_CLASSES } from '../src/classes.ts'

// A site's Tailwind build reads `dist/classes.txt`, not this package's code: a class that the script adds by name must be in the list.
it('lists every class name that the script adds as a literal', () => {
  const source = path.resolve(import.meta.dirname, '../src')
  const added = new Set<string>()
  for (const file of readdirSync(source).filter((name) => name.endsWith('.ts'))) {
    const text = readFileSync(path.join(source, file), 'utf8')
    // `add('a', 'b')`: every argument that is a literal. `toggle('a', condition)`: the first argument only.
    for (const call of text.matchAll(/classList\.add\(([^()]*)\)/g)) for (const name of call[1]!.matchAll(/'([^']+)'/g)) added.add(name[1]!)
    for (const call of text.matchAll(/classList\.toggle\('([^']+)'/g)) added.add(call[1]!)
  }
  expect(added.size).toBeGreaterThan(0)
  expect([...added].filter((name) => !ALL_CLASSES.includes(name)).sort()).toEqual([])
})
