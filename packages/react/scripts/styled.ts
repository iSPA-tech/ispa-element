// Writes `dist/styled/`: the exports of the package, where each component brings the stylesheets that it draws with.
// Nothing is listed by hand. A module that imports `buttonRecipe` needs `button.css`, and a component needs the files of every module below it.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import * as core from '@ispa-tech/element-core'
import type { Recipe } from '@ispa-tech/element-core'

const dist = path.resolve(import.meta.dirname, '../dist')
const out = path.join(dist, 'styled')
const styles = path.resolve(import.meta.dirname, '../../css/dist')
const IMPORT = /\bimport\s*(?:\{([^}]*)\}\s*from\s*)?["']([^"']+)["']/g

const importsOf = (file: string) =>
  [...readFileSync(file, 'utf8').matchAll(IMPORT)].map(([, names = '', from = '']) => ({
    from,
    // The name in the other module; the local name after `as` is the minifier's.
    names: names.split(',').map((name) => name.trim().split(/\s/)[0]!).filter(Boolean),
  }))

function stylesOf(file: string, seen = new Set<string>()): Set<string> {
  const found = new Set<string>()
  if (seen.has(file)) return found
  seen.add(file)
  for (const { from, names } of importsOf(file)) {
    if (from.startsWith('.')) for (const id of stylesOf(path.resolve(path.dirname(file), from), seen)) found.add(id)
    if (from !== '@ispa-tech/element-core') continue
    for (const name of names) if (name.endsWith('Recipe')) found.add((core[name as keyof typeof core] as unknown as Recipe).block.replace(/^ispa-/, ''))
  }
  return found
}

rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
const index: string[] = []
for (const { from, names } of importsOf(path.join(dist, 'index.js'))) {
  const files = from.startsWith('.') ? [...stylesOf(path.resolve(dist, from))].sort() : []
  const bare = files.length ? undefined : names.find((name) => /^I[A-Z]/.test(name))
  if (bare) throw new Error(`${bare} imports no recipe, so its stylesheets are unknown`)
  if (!files.length) {
    index.push(`export { ${names.join(', ')} } from '${from.startsWith('.') ? `.${from}` : from}'`)
    continue
  }
  const missing = files.filter((id) => !existsSync(path.join(styles, `${id}.css`)))
  if (missing.length) throw new Error(`no stylesheet for ${missing.join(', ')} (${from}): build element-css first`)
  const module = path.basename(from)
  // Constants of its own, and not a plain re-export: a bundler skips the imports of a module that only passes names on.
  writeFileSync(path.join(out, module), [
    ...files.map((id) => `import '@ispa-tech/element-css/${id}.css'`),
    `import { ${names.map((name, i) => `${name} as part${i}`).join(', ')} } from '.${from}'`,
    ...names.map((name, i) => `export const ${name} = part${i}`),
    '',
  ].join('\n'))
  index.push(`export { ${names.join(', ')} } from './${module}'`)
}
writeFileSync(path.join(out, 'index.js'), `${index.join('\n')}\n`)
