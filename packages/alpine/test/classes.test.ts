import { readdirSync, readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { ALL_CLASSES } from '../src/classes.ts'

// A site's Tailwind build reads `dist/classes.txt`, not this package's code: a class that the script adds by name must be in the list.
it('lists every class name that the script adds as a literal', () => {
  const source = new URL('../src/', import.meta.url)
  const added = new Set<string>()
  for (const file of readdirSync(source).filter((name) => name.endsWith('.ts'))) {
    const text = readFileSync(new URL(file, source), 'utf8')
    for (const call of text.matchAll(/classList\.(?:add|toggle)\(([^)]*)\)/g)) for (const name of call[1]!.matchAll(/'([^']+)'/g)) added.add(name[1]!)
  }
  expect(added.size).toBeGreaterThan(0)
  expect([...added].filter((name) => !ALL_CLASSES.includes(name)).sort()).toEqual([])
})
