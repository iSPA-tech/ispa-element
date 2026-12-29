// Measures the scanner of `check` on the fixture set: the numbers here are the ones the project reports.
// Each fixture marks its wrong lines with the word WRONG; every other line is correct code.
import assert from 'node:assert/strict'
import { cpSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { current, lookup, project, repo, version, withoutStates } from './helpers.mjs'

const fixtures = join(repo, 'agent-skills/test/fixtures/scan')
const root = project({ adapters: { vue: version, react: version, svelte: version }, blade: version })

const files = ['page.vue', 'page.tsx', 'page.blade.php', 'Page.svelte']

/** The same registry as an older one that records no verification states. */
const older = withoutStates(...['vue', 'react', 'svelte', 'blade'].flatMap((adapter) => ['button', 'input', 'modal'].map((name) => `${adapter}/${name}.json`)))

/** Wrong lines the scanner is known to miss: the limits of a text scan, and (without states) what it may not call wrong. */
const RUNS = {
  'the registry as it is': {
    contracts: current,
    // local alias, run-time component, object given to v-bind or spread, the name of a native attribute; a Blade tag that does not exist.
    missed: { 'page.vue': [24, 27, 28, 30], 'page.tsx': [23, 25, 27], 'page.blade.php': [7, 13, 15], 'Page.svelte': [14, 15] },
  },
  'a registry without states': {
    contracts: older,
    // In addition: line 22 is an event, Blade lines 10, 11 and 14 are names of an entry that no state confirms: UNKNOWN, not a finding.
    missed: { 'page.vue': [22, 24, 27, 28, 30], 'page.tsx': [23, 25, 27], 'page.blade.php': [7, 10, 11, 12, 13, 14, 15], 'Page.svelte': [14, 15] },
  },
}

for (const [run, { contracts, missed }] of Object.entries(RUNS)) {
  const root = project({ adapters: { vue: version, react: version, svelte: version }, blade: version, contracts })
  for (const file of files) {
    test(`check on ${file}, ${run}: no finding on correct code, and only the known misses`, () => {
      cpSync(join(fixtures, file), join(root, file))
      const { out, err } = lookup(root, 'check', file)
      const wrong = readFileSync(join(root, file), 'utf8').split('\n').flatMap((line, i) => (i && line.includes('WRONG') ? [i + 1] : []))
      const lines = (levels) => [...new Set([...out.matchAll(new RegExp(`:(\\d+) (${levels}) `, 'g'))].map((m) => Number(m[1])))]
      const found = lines('ERROR|WARN')
      assert.deepEqual(found.filter((line) => !wrong.includes(line)), [], `false positives\n${out}${err}`)
      assert.deepEqual(wrong.filter((line) => !found.includes(line)), missed[file], `false negatives\n${out}${err}`)
      console.log(`# ${file}, ${run}: ${wrong.length} wrong, ${found.length} found, ${wrong.length - found.length} missed, 0 false positives, ${lines('UNKNOWN').length} lines UNKNOWN`)
    })
  }
}
