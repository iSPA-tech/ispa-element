// Writes what the build needs from the definitions into src/generated (not committed):
// a preview for each component in Vue and React, the code and the key of every Blade combination, and then the HTML that PHP makes of it.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { codeOf, combinations, definitions, keyOf, previewSource } from '../src/definitions.ts'

const root = path.resolve(import.meta.dirname, '..')
const out = path.join(root, 'src/generated')
rmSync(out, { recursive: true, force: true })
for (const folder of ['vue', 'react', 'blade']) mkdirSync(path.join(out, folder), { recursive: true })

const blade: Record<string, Record<string, string>> = {}
for (const definition of definitions) {
  writeFileSync(path.join(out, 'vue', `${definition.id}.vue`), previewSource(definition, 'vue'))
  writeFileSync(path.join(out, 'react', `${definition.id}.tsx`), previewSource(definition, 'react'))
  blade[definition.id] = Object.fromEntries(combinations(definition).map((values) => [keyOf(definition, values), codeOf(definition, 'blade', values)]))
}
writeFileSync(path.join(out, 'blade-code.json'), JSON.stringify(blade))
execFileSync('php', [path.join(root, 'scripts/render.php'), out], { stdio: 'inherit' })

// The Alpine expressions in that HTML, written as functions: the page must not make functions of text (src/blade-main.ts).
const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#039': "'" }
const expressions = new Set(['{}'])
for (const { id } of definitions) {
  for (const html of Object.values<string>(JSON.parse(readFileSync(path.join(out, 'blade', `${id}.json`), 'utf8')))) {
    for (const [, name, text] of html.matchAll(/\s((?:x-|@|:)[\w:.-]*)="([^"]*)"/g)) {
      const expression = text.replace(/&(\w+|#039);/g, (all, entity) => entities[entity] ?? all).trim()
      if (!expression || /^x-(ref|transition|cloak|teleport)/.test(name)) continue
      expressions.add(name === 'x-for' ? expression.replace(/^.* in /, '') : expression)
      // `x-model` and `x-modelable` also write.
      if (/^x-model(able)?(\.|$)/.test(name)) expressions.add(`${expression} = __placeholder`)
    }
  }
}
const functions = [...expressions].sort().map((expression) => {
  let body = `return (${expression})`
  try {
    // Only to see whether it is one expression or some statements.
    new Function('scope', `with (scope) { ${body} }`)
  } catch {
    body = expression
  }
  return `${JSON.stringify(expression)}: function (scope) { with (scope) { ${body} } }`
})
mkdirSync(path.join(root, 'public'), { recursive: true })
writeFileSync(path.join(root, 'public/blade-expressions.js'), `var bladeExpressions = {\n${functions.join(',\n')}\n}\n`)
console.log(`${functions.length} Alpine expressions`)
