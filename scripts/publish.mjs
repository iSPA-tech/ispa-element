#!/usr/bin/env node
/*
 * Publishes one release of the public packages in two steps. release.yml calls both; the first needs no rights on npm.
 *
 *   node scripts/publish.mjs pack    --version YYYY.M.N --sha <sha> --dir <folder>
 *       packs every public package and checks the package.json inside each file
 *   node scripts/publish.mjs publish --version YYYY.M.N --sha <sha> --dir <folder> [--mode publish|resume]
 *       publishes those files on dist-tag `latest`, dependencies first, and stops at the first one npm refuses
 *
 * `publish` stops before the first package when npm has any of them under this number. `resume` finishes a release that
 * stopped halfway: it publishes only what is missing, and only when npm's provenance names the same commit for what is there.
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { parseArgs } from 'node:util'
import {
  closingReport,
  commitProblems,
  flutterVersions,
  integrityOf,
  isRealNpm,
  manifestProblems,
  npmRegistry,
  npmStates,
  planPublish,
  publicPackages,
  publishOrder,
  sourceProblems,
  stopOn,
} from './lib/release.mjs'

const root = path.resolve(import.meta.dirname, '..')
const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    version: { type: 'string' },
    sha: { type: 'string' },
    dir: { type: 'string' },
    mode: { type: 'string', default: 'publish' },
  },
})
const { version, sha, mode } = values
if (!['pack', 'publish'].includes(positionals[0]) || !values.dir) {
  console.error('Usage: node scripts/publish.mjs pack|publish --version YYYY.M.N --sha <sha> --dir <folder> (see the top of the file)')
  process.exit(1)
}
const dir = path.resolve(values.dir)
const list = path.join(dir, 'release.json')
const manifestOf = (file) => JSON.parse(execFileSync('tar', ['-xOzf', file, 'package/package.json'], { encoding: 'utf8' }))

if (positionals[0] === 'pack') {
  stopOn([...commitProblems(root, sha), ...sourceProblems(root, version)])
  mkdirSync(dir, { recursive: true })
  if (readdirSync(dir).length) stopOn([`${dir} is not empty.`])
  const packed = publicPackages(root).map((pkg) => {
    const file = `${pkg.json.name.replace('@', '').replace('/', '-')}-${version}.tgz`
    execFileSync('pnpm', ['pack', '--out', path.join(dir, file)], { cwd: pkg.dir, stdio: ['ignore', 'ignore', 'inherit'] })
    return { file, manifest: manifestOf(path.join(dir, file)) }
  })
  const manifests = packed.map(({ manifest }) => manifest)
  stopOn(manifestProblems(manifests, version))
  const packages = publishOrder(manifests).map((manifest) => {
    const { file } = packed.find((entry) => entry.manifest === manifest)
    return { name: manifest.name, file, integrity: integrityOf(path.join(dir, file)) }
  })
  writeFileSync(list, `${JSON.stringify({ version, sha, packages }, null, 2)}\n`)
  console.log(`Packed ${packages.length} packages of ${version} from ${sha}.`)
} else {
  // npm takes packages only from release.yml. A real publish from anywhere else is a mistake and stops here.
  const real = isRealNpm()
  if (real && !process.env.GITHUB_WORKFLOW_REF?.includes('/.github/workflows/release.yml@'))
    stopOn(['The packages go to npm only from the workflow release.yml. Set RELEASE_NPM_REGISTRY for a rehearsal.'])

  stopOn([...commitProblems(root, sha), ...sourceProblems(root, version)])
  if (!existsSync(list)) stopOn([`${list} does not exist; run "pack" first.`])
  const release = JSON.parse(readFileSync(list, 'utf8'))
  const expected = publicPackages(root).map(({ json }) => json.name).sort()
  const listed = release.packages.map(({ name }) => name).sort()
  stopOn([
    ...(release.version === version && release.sha === sha ? [] : [`The packed files are ${release.version} from ${release.sha}.`]),
    ...(expected.join() === listed.join() ? [] : [`Packed are ${listed.join(', ')}; public are ${expected.join(', ')}.`]),
    ...release.packages
      .filter(({ file, integrity }) => integrityOf(path.join(dir, file)) !== integrity)
      .map(({ file }) => `${file} is not the file that was packed.`),
  ])
  // The files come from the job that ran the code of the dependencies, so their names, numbers and pins are read again here.
  const manifests = release.packages.map(({ file }) => manifestOf(path.join(dir, file)))
  stopOn([
    ...manifestProblems(manifests, version),
    ...manifests.flatMap(({ name }, index) => (name === release.packages[index].name ? [] : [`${release.packages[index].file} contains ${name}.`])),
  ])

  const [states, flutter] = await Promise.all([npmStates(listed, version), flutterVersions()])
  const plan = planPublish({ version, sha, mode, states, flutter })
  stopOn(plan.problems)

  const queue = release.packages.filter(({ name }) => plan.missing.includes(name))
  console.log(`${version} from ${sha}: ${states.length - queue.length} on npm, ${queue.length} to publish.`)
  const report = (text) => process.env.GITHUB_STEP_SUMMARY && appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`)
  for (const [index, { name, file }] of queue.entries()) {
    const args = ['publish', `./${file}`, '--tag', 'latest', '--access', 'public', '--ignore-scripts']
    if (!real) args.push('--registry', npmRegistry())
    if (spawnSync('npm', args, { cwd: dir, stdio: 'inherit' }).status !== 0) {
      const left = queue.slice(index).map((entry) => entry.name)
      const text = `npm refused ${name}. Published in this run: ${index}. Not published: ${left.join(', ')}.`
      const next =
        (left.length === states.length
          ? `npm has nothing of ${version}. Correct the cause, then start the Release workflow again with mode publish: from ${sha}, or from a later commit of v2 that passed the checks.`
          : `${version} is on npm in part. Correct the cause, then start the Release workflow again with sha ${sha} and mode resume. If the release files of this commit are the cause, the workflow cannot complete it and the owner decides (CONTRIBUTING.md, "When a release cannot be completed").`) +
        ' Do not raise the number.'
      report(`### ${version} is not complete\n\n${text}\n\n${next}`)
      stopOn([text], next)
    }
  }

  // npm answers for a new version after seconds to minutes. What it accepted is published, so a slow answer is no failure.
  let open = listed
  for (let attempt = 0; open.length && attempt < 20; attempt++) {
    if (attempt) await sleep(15_000)
    open = (await npmStates(open, version)).filter(({ used }) => !used).map(({ name }) => name)
  }
  if (open.length) console.log(`::warning::npm accepted ${version} but does not show it yet for: ${open.join(', ')}. Look again before the tag.`)
  else console.log(`${version} is complete: ${listed.length} of ${listed.length} packages answer.`)
  report(closingReport(version, sha, listed, open))
}
