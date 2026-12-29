// The recipes: short, listed once in SKILL.md, and every command, component and API name in them exists.
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { test } from 'node:test'
import { current, lookup, project, repo, version } from './helpers.mjs'

const shared = join(repo, 'agent-skills/shared')
const skill = readFileSync(join(shared, 'SKILL.md'), 'utf8')
const recipes = Object.fromEntries(readdirSync(join(shared, 'recipes')).map((f) => [f, readFileSync(join(shared, 'recipes', f), 'utf8')]))
const ADAPTERS = ['vue', 'react', 'svelte', 'html', 'astro', 'blade']
const roots = Object.fromEntries(ADAPTERS.map((a) => [a, a === 'blade' ? project({ blade: version }) : project({ adapters: { [a]: version } })]))
const help = lookup(roots.vue).out
const code = (text) => [...text.matchAll(/`([^`\n]+)`/g)].map((m) => m[1])
// What stands in for a placeholder when a command of a recipe is run.
const FILL = { '<component>': ['select'], '<component...>': ['select', 'input'], '<field': ['select'], 'components...>': ['input'], '<name>': ['value'], '<Name>': ['ITableColumn'], '<need>': ['choose a date'], '<what it does>': ['choose a date'], '<old name>': ['select'], '<old': ['select'], 'name>': [], '<from>': ['vue'], '<to>': ['react'], '<id>': ['type-not-exported'], '<command>': [] }
const flat = (name) => name.replace(/[^a-z]/gi, '').toLowerCase()

test('the ten recipes are there, short, and SKILL.md holds one line about them', () => {
  assert.deepEqual(Object.keys(recipes), ['add-crud-screen.md', 'add-form.md', 'add-page.md', 'build-errors.md', 'convert-adapter.md', 'migrate-component.md', 'new-application.md', 'review-application.md', 'upgrade-version.md', 'visual-problems.md'])
  for (const [file, text] of Object.entries(recipes)) {
    assert.ok(text.length < 2600, `${file}: ${text.length} characters`)
    assert.ok(skill.includes(file.replace('.md', '')), file)
  }
  assert.equal(skill.split('\n').filter((l) => l.includes('recipes/')).length, 1)
})

test('links of the skill, the references and the recipes lead to a file', () => {
  for (const [dir, files] of [['', ['SKILL.md']], ['recipes', Object.keys(recipes)], ['references', readdirSync(join(shared, 'references'))]]) for (const file of files)
    for (const [, to] of readFileSync(join(shared, dir, file), 'utf8').matchAll(/\]\((?!https?:)([^)#]+)\)/g)) assert.ok(existsSync(resolve(shared, dir, to)), `${file} -> ${to}`)
})

test('every API that a recipe names is in the registry of that adapter', () => {
  let names = 0
  for (const [file, text] of Object.entries(recipes)) for (const token of code(text)) {
    // A component or function of the library is written as `adapter:component.name`, so that it can be looked up here.
    assert.ok(!/^<?(I[A-Z]\w+|i-\w|x-ispa)/.test(token), `${file}: write ${token} as adapter:component`)
    const [, adapter, component, name] = token.match(/^(vue|react|svelte|html|astro|blade):([a-z-]+)(?:\.([\w-]+))?$/) ?? []
    if (!adapter) continue
    names++
    const d = JSON.parse(readFileSync(join(current, 'registry', adapter, `${component}.json`), 'utf8'))
    assert.notEqual(d.status, 'missing', `${file}: ${token}`)
    if (name) assert.ok([...d.api.props, ...d.api.events, ...d.api.slots, ...Object.keys(d.signatures?.exposed ?? {})].some((n) => flat(n) === flat(name)), `${file}: ${token}`)
  }
  assert.ok(names > 25, String(names))
})

test('every command that the skill and a recipe name runs, with an example in place of a placeholder', () => {
  const commands = new Set([...help.matchAll(/^ {2}([a-z]+)\b/gm)].map((m) => m[1]))
  for (const [file, text] of [...Object.entries(recipes), ['SKILL.md', skill]]) for (const token of code(text).filter((t) => t.startsWith('lookup '))) {
    const [, command, ...rest] = token.match(/"[^"]*"|'[^']*'|\S+/g)
    if (command === '<command>' || command === '<name>') continue
    assert.ok(commands.has(command), `${file}: ${token}`)
    for (const flag of rest.filter((r) => r.startsWith('--'))) assert.ok(help.includes(flag), `${file}: ${token}`)
    if (command === 'check') continue
    const args = rest.map((r) => r.replace(/^["']|["']$/g, '')).flatMap((r) => (command === 'show' && rest[0] === r && r === '<name>' ? ['button'] : FILL[r] ?? [r]))
    assert.ok(!args.some((r) => /[<>]/.test(r)), `${file}: no example for a placeholder of ${token}`)
    assert.ok(ADAPTERS.some((a) => lookup(roots[a], command, ...args, ...(args.includes('--adapter') ? [] : ['--adapter', a])).code === 0), `${file}: ${token}`)
  }
})

test('ids of mistakes and levels in the recipes are real', () => {
  const ids = JSON.parse(readFileSync(join(shared, 'data/mistakes.json'), 'utf8')).mistakes.map((m) => m.id)
  for (const [file, text] of Object.entries(recipes)) for (const [, id] of text.matchAll(/`\[([a-z-]+)\]`/g)) assert.ok(ids.includes(id), `${file}: ${id}`)
})
