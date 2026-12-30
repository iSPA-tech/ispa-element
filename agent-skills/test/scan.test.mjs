// Measures the scanner of `check` on the fixture set: the numbers here are the ones the project reports.
// Each fixture marks its wrong lines with the word WRONG; every other line is correct code.
import assert from 'node:assert/strict'
import { cpSync, readFileSync, symlinkSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { current, lookup, project, put, repo, version, withoutStates } from './helpers.mjs'

const fixtures = join(repo, 'agent-skills/test/fixtures/scan')
const root = project({ adapters: { vue: version, react: version, svelte: version }, blade: version })

const files = ['page.vue', 'page.tsx', 'page.blade.php', 'Page.svelte']

/** The same registry as an older one that records no verification states. */
const older = withoutStates(...['vue', 'react', 'svelte', 'blade'].flatMap((adapter) => ['button', 'input', 'modal'].map((name) => `${adapter}/${name}.json`)))

/** Wrong lines the scanner is known to miss: the limits of a text scan, and (without states) what it may not call wrong. */
const RUNS = {
  'the registry as it is': {
    contracts: current,
    // run-time component, object given to v-bind or spread, the name of a native attribute; a Blade tag that does not exist.
    missed: { 'page.vue': [27, 28, 30], 'page.tsx': [25, 27], 'page.blade.php': [7, 13, 15], 'Page.svelte': [14, 15] },
  },
  'a registry without states': {
    contracts: older,
    // In addition: line 22 is an event, Blade lines 10, 11 and 14 are names of an entry that no state confirms: UNKNOWN, not a finding.
    missed: { 'page.vue': [22, 27, 28, 30], 'page.tsx': [25, 27], 'page.blade.php': [7, 10, 11, 12, 13, 14, 15], 'Page.svelte': [14, 15] },
  },
}

// The same files read with the compilers of the project, as an application has them installed.
RUNS['the compilers of the project'] = { ...RUNS['the registry as it is'], compilers: true }

for (const [run, { contracts, missed, compilers }] of Object.entries(RUNS)) {
  const root = project({ adapters: { vue: version, react: version, svelte: version }, blade: version, contracts })
  if (compilers) for (const [name, from] of [['vue', 'packages/vue/node_modules/vue'], ['typescript', 'node_modules/typescript']]) symlinkSync(join(repo, from), join(root, 'node_modules', name), 'junction')
  for (const file of files) {
    test(`check on ${file}, ${run}: no finding on correct code, and only the known misses`, () => {
      cpSync(join(fixtures, file), join(root, file))
      const { out, err } = lookup(root, 'check', file)
      assert.match(out, compilers && file === 'page.vue' ? /read with vue\/compiler-sfc \d/ : compilers && file === 'page.tsx' ? /read with typescript \d/ : /read with text scanner/)
      const wrong = readFileSync(join(root, file), 'utf8').split('\n').flatMap((line, i) => (i && line.includes('WRONG') ? [i + 1] : []))
      const lines = (levels) => [...new Set([...out.matchAll(new RegExp(`:(\\d+) (${levels}) `, 'g'))].map((m) => Number(m[1])))]
      const found = lines('ERROR|WARN')
      assert.deepEqual(found.filter((line) => !wrong.includes(line)), [], `false positives\n${out}${err}`)
      assert.deepEqual(wrong.filter((line) => !found.includes(line)), missed[file], `false negatives\n${out}${err}`)
      console.log(`# ${file}, ${run}: ${wrong.length} wrong, ${found.length} found, ${wrong.length - found.length} missed, 0 false positives, ${lines('UNKNOWN').length} lines UNKNOWN`)
    })
  }
}

test('--scan leaves the compilers of the project alone, and a file that does not parse is read by the scanner', () => {
  const root = project({ adapters: { vue: version } })
  symlinkSync(join(repo, 'packages/vue/node_modules/vue'), join(root, 'node_modules/vue'), 'junction')
  cpSync(join(fixtures, 'page.vue'), join(root, 'page.vue'))
  assert.match(lookup(root, 'check', 'page.vue', '--scan').out, /read with text scanner/)
  put(root, 'Broken.vue', '<template><IButton variant="primry">Save</template>\n')
  const { out } = lookup(root, 'check', 'Broken.vue')
  assert.match(out, /Broken\.vue:1 ERROR <IButton> variant="primry"[\s\S]*read with text scanner/)
})

test('a tag in a text, a comparison or a type is not a component for a compiler', () => {
  const root = project({ adapters: { react: version } })
  symlinkSync(join(repo, 'node_modules/typescript'), join(root, 'node_modules/typescript'), 'junction')
  put(root, 'a.tsx', "import { IButton, IModal } from '@ispa-tech/element-react'\nconst help = `\n <IButton colour=\"red\" /> `\nexport const A = ({ n, close }) => n <IButton.length ? null : <IModal open onClose={close} footer={<IButton colour=\"red\">x</IButton>} />\n")
  const { out } = lookup(root, 'check', 'a.tsx')
  assert.equal(out.match(/has no prop "colour"/g).length, 1, out)
  assert.match(out, /a\.tsx:4 WARN <IButton> has no prop "colour"/)
})
