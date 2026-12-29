// Measures the scanner of `check` on the fixture set: the numbers here are the ones the project reports.
// Each fixture marks its wrong lines with the word WRONG; every other line is correct code.
import assert from 'node:assert/strict'
import { cpSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { contractsCopy, current, lookup, project, repo, version } from './helpers.mjs'

const fixtures = join(repo, 'agent-skills/test/fixtures/scan')
const root = project({ adapters: { vue: version, react: version, svelte: version }, blade: version })

const files = ['page.vue', 'page.tsx', 'page.blade.php', 'Page.svelte']

/** The entries the fixtures use, with every list marked as confirmed: what the scanner can do once the registry says so. */
const confirmed = contractsCopy((dir) => {
  for (const adapter of ['vue', 'react', 'svelte', 'blade']) for (const name of ['button', 'input', 'modal']) {
    const file = join(dir, 'registry', adapter, `${name}.json`)
    writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, 'utf8')), states: { props: 'verified', events: 'verified', slots: 'verified' } }))
  }
})

/** Wrong lines the scanner is known to miss: the limits of a text scan, and (without states) what it may not call wrong. */
const RUNS = {
  'the registry as it is': {
    contracts: current,
    // Line 22 is an event, Blade lines 10, 11, 13 and 15 are names of an entry that no state confirms: UNKNOWN, not a finding.
    missed: { 'page.vue': [22, 24, 27, 28, 30], 'page.tsx': [23, 25, 27], 'page.blade.php': [7, 10, 11, 12, 13, 14, 15], 'Page.svelte': [14, 15] },
  },
  'lists confirmed by a state': {
    contracts: confirmed,
    // local alias, run-time component, object given to v-bind or spread, the name of a native attribute; a Blade tag that does not exist.
    missed: { 'page.vue': [24, 27, 28, 30], 'page.tsx': [23, 25, 27], 'page.blade.php': [7, 13, 15], 'Page.svelte': [14, 15] },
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
