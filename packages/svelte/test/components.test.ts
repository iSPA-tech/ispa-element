import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const src = path.resolve(import.meta.dirname, '../src')
const files = readdirSync(path.join(src, 'components')).filter((file) => file.endsWith('.svelte'))
const dashed = (name: string) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)

describe.each(files)('%s', (file) => {
  const source = readFileSync(path.join(src, 'components', file), 'utf8')
  it('brings the styles of what it draws', () => {
    // `badgeRecipe` is the file badge.css.
    const drawn = new Set(Array.from(source.matchAll(/\b([a-z]\w*)Recipe\b/g), ([, name]) => `${dashed(name!)}.css`))
    const brought = Array.from(source.matchAll(/import '@ispa-tech\/element-css\/([\w-]+\.css)'/g), ([, name]) => name!)
    expect(brought.sort()).toEqual([...drawn].sort())
    expect(source).toContain("import '../base.ts'")
  })
  it('brings the script when it has a tag', () => {
    if (/<ispa-|'ispa-[a-z-]+'/.test(source)) expect(source).toMatch(/^ {2}behave\(\)$/m)
  })
  it('is in the index', () => {
    const name = file.replace('.svelte', '').replace(/(?:^|-)(\w)/g, (_, letter: string) => letter.toUpperCase())
    expect(readFileSync(path.join(src, 'index.ts'), 'utf8')).toContain(`export { default as ${name} } from './components/${file}'`)
  })
})
