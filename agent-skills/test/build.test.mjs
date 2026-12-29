import assert from 'node:assert/strict'
import { appendFileSync, cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build, render, stale } from '../build.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const scratch = mkdtempSync(join(tmpdir(), 'skill-build-'))
after(() => rmSync(scratch, { recursive: true, force: true }))
const copy = (name) => {
  cpSync(root, join(scratch, name), { recursive: true })
  return join(scratch, name)
}
const read = (path) => readFileSync(join(root, path), 'utf8')

test('the committed wrappers match the shared source', () => assert.deepEqual(stale(root), []))

test('a change of the shared source makes every wrapper stale', () => {
  const base = copy('source')
  appendFileSync(join(base, 'shared/references/forms.md'), 'One more line.\n')
  assert.deepEqual(stale(base).sort(), ['differs: claude/ispa-element/skills/ispa-element/references/forms.md', 'differs: codex/skills/ispa-element/references/forms.md'])
  build(base)
  assert.deepEqual(stale(base), [])
})

test('a hand edit and a file that no source makes are reported', () => {
  const base = copy('edited')
  appendFileSync(join(base, 'codex/AGENTS.snippet.md'), 'edited\n')
  writeFileSync(join(base, 'codex/extra.md'), 'x\n')
  assert.deepEqual(stale(base).sort(), ['differs: codex/AGENTS.snippet.md', 'not generated: codex/extra.md'])
})

test('SKILL.md is short, has only the portable frontmatter and fills its placeholder', () => {
  for (const [path, text] of Object.entries(render(root)).filter(([p]) => p.endsWith('SKILL.md'))) {
    assert.ok(text.split('\n').length < 150, path)
    const front = text.match(/^---\n([\s\S]*?)\n---\n/)[1].split('\n').map((l) => l.split(':')[0])
    assert.deepEqual(front, ['name', 'description'], path)
    assert.ok(!text.includes('{{'), path)
    assert.ok(text.match(/^description: (.*)$/m)[1].length <= 1024, path)
    // An unquoted YAML value cannot hold ': ' or ' #'; Codex drops such a skill without a word.
    for (const [, value] of text.match(/^---\n([\s\S]*?)\n---\n/)[1].matchAll(/^\w+: (.*)$/gm)) assert.doesNotMatch(value, /: | #/, path)
  }
})

test('SKILL.md names no command that the script lacks, and no reference that is missing', () => {
  const skill = read('shared/SKILL.md')
  const script = read('shared/scripts/element-lookup.mjs')
  for (const [, command] of skill.matchAll(/`lookup (\w+)/g)) assert.ok(command === 'command' || script.includes(`element-lookup ${command}`) || script.includes(`  ${command}`), command)
  for (const [, link] of skill.matchAll(/\]\((references\/[^)]+)\)/g)) assert.ok(existsSync(join(root, 'shared', link)), link)
})

test('every repository file that a reference cites exists', () => {
  const repo = resolve(root, '..')
  for (const [path, text] of Object.entries(render(root)).filter(([p]) => p.startsWith('codex/skills') && p.includes('references'))) {
    assert.match(text, /## Sources/, path)
    for (const [file] of text.matchAll(/\b(?:packages|examples)\/[\w./-]+\.(?:md|php|ts)/g)) assert.ok(existsSync(join(repo, file)), `${path}: ${file}`)
  }
})
