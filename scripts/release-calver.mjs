#!/usr/bin/env node
/*
 * Stable release step (spec 11b): every public package gets one CalVer number `YYYY.M.N`.
 *
 * Changesets cannot compute CalVer, so this script lets Changesets consume the pending changesets and write the
 * changelogs, then sets the CalVer number itself:
 *   1. leaves pre mode if the repository is in it (`changeset pre exit`),
 *   2. runs `changeset version`,
 *   3. sets `version` of every public package to the CalVer number and renames the changelog heading Changesets
 *      wrote to it; a package without changes gets a short entry, because all packages share one number.
 *
 * The Shopify extension and the Flutter package, which are not on npm, get the number too, and so do the agent plugins (agent-skills).
 *
 * It refuses a number that npm or pub.dev already has, or that is lower than a published one, before it changes a file.
 *
 * Usage: node scripts/release-calver.mjs 2026.12.0
 * Then commit the result as "Version Packages (YYYY.M.N)" and bring it into v2 with a pull request. The merge publishes nothing.
 * When the checks have passed on the merged commit, start the Release workflow by hand with the version and the SHA of that commit
 * (CONTRIBUTING.md, "Release"). The Flutter package goes to pub.dev by hand afterwards: `flutter pub publish` in packages/flutter.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { flutterVersions, isCalver, newNumberProblems, npmStates, pendingChangesets, sourceProblems, stopOn, workspacePackages } from './lib/release.mjs'

const version = process.argv[2]
if (!isCalver(version)) {
  console.error('Usage: node scripts/release-calver.mjs YYYY.M.N (month and counter without leading zeros)')
  process.exit(1)
}

const root = path.resolve(import.meta.dirname, '..')
const run = (...args) => execFileSync('pnpm', args, { cwd: root, stdio: 'inherit' })

const all = workspacePackages(root)
const packages = all.filter(({ json }) => !json.private)

stopOn(
  newNumberProblems(version, await npmStates(packages.map(({ json }) => json.name), version), await flutterVersions()),
  'No file was changed.',
)

const before = new Map(packages.map(({ json }) => [json.name, json.version]))

if (existsSync(path.join(root, '.changeset/pre.json'))) run('changeset', 'pre', 'exit')
run('changeset', 'version')

// changeset writes its own semver bump (a minor turns 2026.12 into 2026.13) into the
// "Updated dependencies" lines too; map each of those numbers to the shared one.
const bumped = new Map(
  packages.map(({ dir, json }) => [json.name, JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8')).version]),
)
const fixDependencyLines = (section) =>
  [...bumped].reduce((acc, [name, v]) => acc.split(`${name}@${v}\n`).join(`${name}@${version}\n`), section)

for (const { dir } of packages) {
  const file = path.join(dir, 'package.json')
  const json = JSON.parse(readFileSync(file, 'utf8'))
  const written = json.version
  json.version = version
  writeFileSync(file, `${JSON.stringify(json, null, 2)}\n`)

  const changelog = path.join(dir, 'CHANGELOG.md')
  const text = existsSync(changelog) ? readFileSync(changelog, 'utf8') : `# ${json.name}\n`
  const heading = `## ${written}\n`
  let next
  if (written !== before.get(json.name) && text.includes(heading)) {
    const start = text.indexOf(heading)
    const end = text.indexOf('\n## ', start + heading.length)
    const section = text.slice(start, end === -1 ? undefined : end)
    // Cut and joined, not `replace`: a `$` in the text of a changeset would be read as a pattern there.
    next = text.slice(0, start) + fixDependencyLines(`## ${version}\n${section.slice(heading.length)}`) + text.slice(start + section.length)
  } else {
    // No changeset touched this package: record the shared number with a line, so its changelog lists the release.
    const entry = `## ${version}\n\nFirst stable release under the shared CalVer number; no change since ${before.get(json.name)}.\n\n`
    const at = text.indexOf('\n## ')
    next = at === -1 ? `${text.trimEnd()}\n\n${entry}` : `${text.slice(0, at + 1)}${entry}${text.slice(at + 1)}`
  }
  writeFileSync(changelog, next)
  console.log(`${json.name}: ${before.get(json.name)} -> ${version}`)
}

// The Shopify extension is not on npm. It goes out as a file of the GitHub release, under the same number.
for (const { dir, json } of all.filter(({ json }) => json.name === '@ispa-tech/element-shopify')) {
  writeFileSync(path.join(dir, 'package.json'), `${JSON.stringify({ ...json, version }, null, 2)}\n`)
  console.log(`${json.name}: ${json.version} -> ${version}`)
}

// The Flutter package is on pub.dev. What stands under "Unreleased" in its changelog, which is written by hand, belongs to this release.
const flutter = path.join(root, 'packages/flutter')
const pubspec = readFileSync(path.join(flutter, 'pubspec.yaml'), 'utf8')
const last = /^version: (.+)$/m.exec(pubspec)[1]
writeFileSync(path.join(flutter, 'pubspec.yaml'), pubspec.replace(/^version: .+$/m, `version: ${version}`))
const notes = readFileSync(path.join(flutter, 'CHANGELOG.md'), 'utf8')
writeFileSync(
  path.join(flutter, 'CHANGELOG.md'),
  notes.includes('## Unreleased\n')
    ? notes.replace('## Unreleased\n', `## ${version}\n`)
    : notes.replace('# Changelog\n', `# Changelog\n\n## ${version}\n\nNo change since ${last}.\n`),
)
console.log(`ispa_element: ${last} -> ${version}`)

// The plugins of agent-skills carry the number of the library; its build reads it from the packages.
if (existsSync(path.join(root, 'agent-skills/build.mjs'))) execFileSync('node', ['agent-skills/build.mjs'], { cwd: root, stdio: 'inherit' })

stopOn(
  [...sourceProblems(root, version), ...pendingChangesets(root).map((file) => `${file} is still pending.`)],
  'The version commit is not complete.',
)
