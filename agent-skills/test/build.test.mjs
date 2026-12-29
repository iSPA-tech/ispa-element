import assert from 'node:assert/strict'
import { appendFileSync, cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build, libraryVersion, render, stale } from '../build.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const scratch = mkdtempSync(join(tmpdir(), 'skill-build-'))
after(() => rmSync(scratch, { recursive: true, force: true }))
// A copy stands in a folder of its own, with the one file of the repository that the build reads and room for the marketplace files.
const copy = (name) => {
  const base = join(scratch, name, 'agent-skills')
  cpSync(root, base, { recursive: true })
  for (const file of ['packages/contracts/package.json', '.claude-plugin/marketplace.json', '.agents/plugins/marketplace.json'])
    cpSync(join(root, '..', file), join(base, '..', file), { recursive: true })
  return base
}
const read = (path) => readFileSync(join(root, path), 'utf8')

test('the committed wrappers match the shared source', () => assert.deepEqual(stale(root), []))

test('a change of the shared source makes every wrapper stale', () => {
  const base = copy('source')
  appendFileSync(join(base, 'shared/references/forms.md'), 'One more line.\n')
  assert.deepEqual(stale(base).sort(), ['differs: claude/ispa-element/skills/ispa-element/references/forms.md', 'differs: codex/ispa-element/skills/ispa-element/references/forms.md'])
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
    // `metadata` is in the Agent Skills format; both tools listed the skill with it.
    assert.deepEqual(front, ['name', 'description', 'metadata', '  version'], path)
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
  for (const [path, text] of Object.entries(render(root)).filter(([p]) => p.startsWith('codex/') && p.includes('references'))) {
    assert.match(text, /## Sources/, path)
    for (const [file] of text.matchAll(/\b(?:packages|examples)\/[\w./-]+\.(?:md|php|ts)/g)) assert.ok(existsSync(join(repo, file)), `${path}: ${file}`)
  }
})

test('the plugins carry the number that every public package of the library has', () => {
  const repo = resolve(root, '..')
  const version = libraryVersion(root)
  const packages = readdirSync(join(repo, 'packages')).map((d) => join(repo, 'packages', d, 'package.json')).filter((f) => existsSync(f)).map((f) => JSON.parse(readFileSync(f, 'utf8'))).filter((p) => !p.private)
  assert.ok(packages.length > 5)
  for (const p of packages) assert.equal(p.version, version, p.name)
  for (const file of ['claude/ispa-element/.claude-plugin/plugin.json', 'codex/ispa-element/.codex-plugin/plugin.json']) assert.equal(JSON.parse(read(file)).version, version, file)
})

test('a new library number makes the plugins stale until the build runs, and the release step runs it', () => {
  const base = copy('release')
  const file = join(base, '../packages/contracts/package.json')
  writeFileSync(file, readFileSync(file, 'utf8').replace(libraryVersion(root), '2099.1.0'))
  assert.deepEqual(stale(base).sort(), ['claude', 'codex'].flatMap((tool) => [`differs: ${tool}/ispa-element/.${tool}-plugin/plugin.json`, `differs: ${tool}/ispa-element/skills/ispa-element/SKILL.md`]))
  build(base)
  assert.deepEqual(stale(base), [])
  assert.match(readFileSync(resolve(root, '../scripts/release-calver.mjs'), 'utf8'), /execFileSync\('node', \['agent-skills\/build\.mjs'\]/)
})

test('the Codex skill folder is portable: it meets the open format, so it also works as .agents/skills/ispa-element of other tools', () => {
  const folder = 'codex/ispa-element/skills/ispa-element'
  const files = Object.entries(render(root)).filter(([p]) => p.startsWith(folder))
  const text = files.find(([p]) => p === `${folder}/SKILL.md`)[1]
  const name = text.match(/^name: (.*)$/m)[1]
  // https://agentskills.io/specification: the name is that of the folder, in lowercase letters, digits and single hyphens.
  assert.equal(name, folder.split('/').at(-1))
  assert.match(name, /^(?=.{1,64}$)[a-z0-9]+(-[a-z0-9]+)*$/)
  for (const [path, body] of files) assert.doesNotMatch(body, /CLAUDE_SKILL_DIR|CLAUDE_PLUGIN_ROOT/, path)
})

test('each generated SKILL.md says its name, description and number, as a copy of the folder has no manifest', () => {
  for (const tool of ['claude', 'codex']) {
    const front = readFileSync(join(root, tool, 'ispa-element/skills/ispa-element/SKILL.md'), 'utf8').match(/^---\n([\s\S]*?)\n---\n/)[1]
    assert.match(front, /^name: ispa-element$/m)
    assert.match(front, /^description: \S/m)
    assert.ok(front.includes(`\nmetadata:\n  version: "${libraryVersion(root)}"`), front)
  }
})

test('each marketplace at the root of the repository points at a plugin that is there', () => {
  const repo = resolve(root, '..')
  const claude = JSON.parse(readFileSync(join(repo, '.claude-plugin/marketplace.json'), 'utf8')).plugins[0]
  const codex = JSON.parse(readFileSync(join(repo, '.agents/plugins/marketplace.json'), 'utf8')).plugins[0]
  assert.equal(claude.name, 'ispa-element')
  assert.equal(codex.name, 'ispa-element')
  assert.ok(existsSync(join(repo, claude.source, '.claude-plugin/plugin.json')))
  assert.ok(existsSync(join(repo, codex.source.path, '.codex-plugin/plugin.json')))
  assert.ok(existsSync(join(repo, codex.source.path, 'skills/ispa-element/SKILL.md')))
})

test('no generated file approves the run of a script in advance', () => {
  for (const [path, text] of Object.entries(render(root))) if (/SKILL\.md$|\.json$|\.yaml$/.test(path)) assert.ok(!/allowed-tools|allowedTools/.test(text), path)
})
