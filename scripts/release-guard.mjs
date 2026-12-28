#!/usr/bin/env node
/*
 * Says whether a commit may go out. Reads only; exits with 1 and the reasons when the answer is no.
 *
 *   node scripts/release-guard.mjs release --version YYYY.M.N --sha <40 characters> [--mode publish|resume]
 *       everything that must hold before release.yml builds the packages
 *   node scripts/release-guard.mjs checks --sha <sha>
 *       the checks passed on this commit after it reached v2 or main (examples site, started by hand)
 *   node scripts/release-guard.mjs tag --tag vYYYY.M.N --sha <sha>
 *       the tag names a version that is complete on npm and was built from this commit, which passed the checks (Blade mirror)
 *
 * GITHUB_TOKEN with `actions: read` is used when it is there.
 */
import path from 'node:path'
import { parseArgs } from 'node:util'
import {
  checkProblems,
  commitProblems,
  flutterVersions,
  INTEGRATION,
  MAIN,
  npmStates,
  originProblems,
  pendingChangesets,
  planPublish,
  publicPackages,
  refProblems,
  sourceProblems,
  stopOn,
} from './lib/release.mjs'

const root = path.resolve(import.meta.dirname, '..')
const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    version: { type: 'string' },
    sha: { type: 'string' },
    mode: { type: 'string', default: 'publish' },
    tag: { type: 'string' },
  },
})
const { sha, mode } = values
const refused = 'Refused.'
const names = () => publicPackages(root).map(({ json }) => json.name)

if (positionals[0] === 'release') {
  const { version } = values
  // What the checkout answers comes first; the network is asked only about a tree that is in order.
  stopOn([
    ...commitProblems(root, sha),
    ...(process.env.GITHUB_REF ? refProblems(process.env.GITHUB_REF, version) : []),
    ...sourceProblems(root, version),
  ])
  const [checks, states, flutter] = await Promise.all([checkProblems(sha), npmStates(names(), version), flutterVersions()])
  const plan = planPublish({ version, sha, mode, states, flutter })
  stopOn([...checks, ...plan.problems])
  const later = pendingChangesets(root)
  if (later.length) console.log(`::warning::${later.length} changesets came after the version commit: ${later.join(', ')}. Their changes go out with ${version}, but its changelog does not name them.`)
  if (flutter.includes(version)) console.log(`Note: pub.dev already has ${version} of the Flutter package.`)
  console.log(`${version} from ${sha} may go out (${mode}). To publish, ${plan.missing.length} of ${states.length}: ${plan.missing.join(', ') || 'none'}`)
} else if (positionals[0] === 'checks') {
  stopOn([...commitProblems(root, sha), ...(await checkProblems(sha, [INTEGRATION, MAIN]))], refused)
  console.log(`The checks passed on ${sha}.`)
} else if (positionals[0] === 'tag') {
  const version = (values.tag ?? '').replace(/^v/, '')
  // For an annotated tag GitHub may name the tag object as the commit of the run, so the run is not compared here.
  stopOn([...commitProblems(root, sha, null), ...sourceProblems(root, version)], refused)
  const [checks, states] = await Promise.all([checkProblems(sha), npmStates(names(), version)])
  const missing = states.filter(({ used }) => !used).map(({ name }) => name)
  const incomplete = missing.length ? [`npm does not have ${version} of: ${missing.join(', ')}. Finish that release first.`] : []
  stopOn([...checks, ...incomplete, ...originProblems(states, sha)], refused)
  console.log(`${values.tag} is a complete release from ${sha}.`)
} else {
  console.error('Usage: node scripts/release-guard.mjs release|checks|tag (see the comment at the top of the file)')
  process.exit(1)
}
