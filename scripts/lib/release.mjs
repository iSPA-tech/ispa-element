/*
 * The rules of a release, shared by release-calver.mjs, release-guard.mjs and publish.mjs.
 *
 * The check functions return a list of problems in plain sentences; an empty list means yes. What cannot be read (a registry or
 * GitHub that does not answer) throws, so that a release stops when a question stays open.
 *
 * Three addresses can be moved for the tests and for scripts/release-rehearsal.mjs: RELEASE_NPM_REGISTRY, RELEASE_PUB_API and
 * GITHUB_API_URL (the last one is set by GitHub itself).
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

const NPM = 'https://registry.npmjs.org/'
export const REPOSITORY = 'iSPA-tech/ispa-element'
export const FLUTTER = 'ispa_element'
export const INTEGRATION = { path: '.github/workflows/integrate.yml', branch: 'v2', job: 'verify / verify' }
export const MAIN = { path: '.github/workflows/ci.yml', branch: 'main', job: 'verify' }

export const npmRegistry = () => process.env.RELEASE_NPM_REGISTRY || NPM
export const isRealNpm = () => /(^|\.)npmjs\.(org|com)$/.test(new URL(npmRegistry()).hostname)
const pubApi = () => process.env.RELEASE_PUB_API || 'https://pub.dev/api/'
const githubApi = () => process.env.GITHUB_API_URL || 'https://api.github.com'

// ---- Numbers

export const isCalver = (version) => /^\d{4}\.(?:[1-9]|1[0-2])\.(?:0|[1-9]\d*)$/.test(version ?? '')

export function compareCalver(a, b) {
  const [x, y] = [a, b].map((version) => version.split('.').map(Number))
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]
}

// ---- The source tree

const SECTIONS = ['dependencies', 'peerDependencies', 'optionalDependencies', 'devDependencies']
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'))

/** Every folder of packages/ with a package.json. */
export const workspacePackages = (root) =>
  readdirSync(path.join(root, 'packages'))
    .map((dir) => path.join(root, 'packages', dir))
    .filter((dir) => existsSync(path.join(dir, 'package.json')))
    .map((dir) => ({ dir, json: readJson(path.join(dir, 'package.json')) }))

export const publicPackages = (root) => workspacePackages(root).filter(({ json }) => !json.private)

/** Internal dependencies whose range `accepts` refuses. */
const badPins = (json, internal, accepts) =>
  SECTIONS.flatMap((section) =>
    Object.entries(json[section] ?? {})
      .filter(([name, range]) => internal.has(name) && !accepts(range))
      .map(([name, range]) => `${json.name}: ${section} has ${name} as "${range}", which is not exact.`),
  )

/** Is the tree a finished version commit for `version`, as release-calver.mjs writes it? */
export function sourceProblems(root, version) {
  if (!isCalver(version)) return [`"${version}" is not a version of the form YYYY.M.N without leading zeros.`]
  const all = workspacePackages(root)
  const internal = new Set(all.map(({ json }) => json.name))
  const problems = []
  if (!all.some(({ json }) => !json.private)) problems.push('No public package was found under packages/.')

  for (const { dir, json } of all) {
    // The Shopify extension is private, but it goes out as a file of the GitHub release under the same number.
    if (json.private && json.name !== '@ispa-tech/element-shopify') continue
    if (json.version !== version) problems.push(`${json.name} has version ${json.version}, not ${version}.`)
    // pnpm writes `workspace:*` as the exact number when it packs; `workspace:^` and `workspace:~` become ranges.
    problems.push(...badPins(json, internal, (range) => range === 'workspace:*' || range === version))
    if (json.private || json.version !== version) continue
    const changelog = path.join(dir, 'CHANGELOG.md')
    if (!existsSync(changelog) || !readFileSync(changelog, 'utf8').includes(`\n## ${version}\n`))
      problems.push(`${json.name} has no "## ${version}" in its CHANGELOG.md.`)
  }

  const pubspec = path.join(root, 'packages/flutter/pubspec.yaml')
  const flutter = existsSync(pubspec) && /^version: (.+)$/m.exec(readFileSync(pubspec, 'utf8'))?.[1].trim()
  if (flutter !== version) problems.push(`The Flutter package has version ${flutter || 'none'}, not ${version}.`)

  const changesets = path.join(root, '.changeset')
  const pending = existsSync(changesets) ? readdirSync(changesets).filter((file) => file.endsWith('.md') && file !== 'README.md') : []
  if (pending.length)
    problems.push(`${pending.length} changesets are pending. A version commit made with scripts/release-calver.mjs leaves none.`)
  if (existsSync(path.join(changesets, 'pre.json'))) problems.push('Changesets is in pre mode.')
  return problems
}

/** Do the package.json files inside the packed files carry `version`, and their internal dependencies exactly that number? */
export function manifestProblems(manifests, version) {
  const internal = new Set(manifests.map((json) => json.name))
  return manifests.flatMap((json) => [
    ...(json.version === version ? [] : [`${json.name} is packed as ${json.version}, not ${version}.`]),
    ...badPins(json, internal, (range) => range === version),
    ...SECTIONS.flatMap((section) =>
      Object.entries(json[section] ?? {})
        .filter(([name, range]) => range.startsWith('workspace:') && !internal.has(name))
        .map(([name, range]) => `${json.name}: ${section} still has ${name} as "${range}" after packing.`),
    ),
  ])
}

/** Dependencies before the packages that need them, so that a release that stops halfway never leaves a package without its core. */
export function publishOrder(manifests) {
  const byName = new Map(manifests.map((json) => [json.name, json]))
  const order = new Set()
  const visit = (json, trail) => {
    if (order.has(json)) return
    if (trail.includes(json.name)) throw new Error(`The packages depend on each other in a circle: ${[...trail, json.name].join(' > ')}`)
    for (const section of ['dependencies', 'peerDependencies', 'optionalDependencies'])
      for (const name of Object.keys(json[section] ?? {}))
        if (byName.has(name)) visit(byName.get(name), [...trail, json.name])
    order.add(json)
  }
  for (const json of [...manifests].sort((a, b) => (a.name < b.name ? -1 : 1))) visit(json, [])
  return [...order]
}

export const integrityOf = (file) => `sha512-${createHash('sha512').update(readFileSync(file)).digest('base64')}`

// ---- The commit

const git = (root, ...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()

/** Is the checkout exactly the requested commit, unchanged, and is that also the commit GitHub started the run for? */
export function commitProblems(root, sha, runSha = process.env.GITHUB_SHA) {
  if (!/^[0-9a-f]{40}$/.test(sha ?? '')) return [`"${sha}" is not a full commit SHA of 40 characters.`]
  const problems = []
  const head = git(root, 'rev-parse', 'HEAD')
  if (head !== sha) problems.push(`The checkout is at ${head}, but ${sha} was requested.`)
  // The provenance npm shows names the commit of the run, so another commit must not be published from it.
  if (runSha && runSha !== sha) problems.push(`The run was started for ${runSha}, but ${sha} was requested.`)
  const changed = git(root, 'status', '--porcelain', '--untracked-files=no')
  if (changed) problems.push(`Tracked files differ from the commit:\n${changed}`)
  return problems
}

export function refProblems(ref, version, mode) {
  const allowed = ['refs/heads/v2', ...(mode === 'resume' ? [`refs/heads/release/${version}`] : [])]
  return allowed.includes(ref) ? [] : [`The run was started on ${ref}. A ${mode} run starts on ${allowed.join(' or ')}.`]
}

// ---- Reading GitHub and the registries

async function get(url, headers = {}) {
  let last
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) await sleep(1000 * attempt)
    try {
      const response = await fetch(url, { headers, signal: AbortSignal.timeout(30_000) })
      if (response.ok) return await response.json()
      if (response.status === 404) return null
      last = `HTTP ${response.status}`
      if (response.status < 500 && response.status !== 429) break
    } catch (error) {
      last = error.message
    }
  }
  throw new Error(`${url} could not be read (${last}). The release stops, because the question it answers stays open.`)
}

const github = (route) =>
  get(`${githubApi()}/repos/${process.env.GITHUB_REPOSITORY || REPOSITORY}/${route}`, {
    accept: 'application/vnd.github+json',
    ...(process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
  })

/**
 * Did the checks pass on exactly this commit? Only a push run of one of `sources` counts. The run of a pull request does not: it
 * carries the head of the branch, but GitHub tested the merge with the target.
 */
export async function checkProblems(sha, sources = [INTEGRATION]) {
  const seen = []
  for (const source of sources) {
    const file = path.posix.basename(source.path)
    const runs = await github(`actions/workflows/${file}/runs?head_sha=${sha}&event=push&branch=${source.branch}&per_page=100`)
    const run = (runs?.workflow_runs ?? [])
      .filter((r) => r.head_sha === sha && r.event === 'push' && r.head_branch === source.branch && r.path === source.path)
      .sort((a, b) => b.id - a.id)[0]
    if (!run) {
      seen.push(`no run of ${file} for a push to ${source.branch}`)
      continue
    }
    const jobs = await github(`actions/runs/${run.id}/jobs?filter=latest&per_page=100`)
    const job = (jobs?.jobs ?? []).find((j) => j.name === source.job && j.head_sha === sha)
    if (job?.conclusion === 'success') return []
    seen.push(`"${source.job}" of run ${run.id} is ${job ? (job.conclusion ?? job.status) : 'missing'}`)
  }
  return [`The checks have not passed on ${sha}: ${seen.join('; ')}.`]
}

/** What npm knows of the version. A version that was withdrawn counts as used: npm never takes its number again. */
export async function npmState(name, version) {
  const at = `${npmRegistry().replace(/\/?$/, '/')}${name.replace('/', '%2f')}`
  // The list of versions lags behind a publish by minutes, the address of one version does not.
  const [one, all] = await Promise.all([get(`${at}/${version}`), get(at)])
  return {
    name,
    latest: all?.['dist-tags']?.latest,
    used: Boolean(one || all?.versions?.[version] || all?.time?.[version] || all?.time?.unpublished?.versions?.includes(version)),
    integrity: (one ?? all?.versions?.[version])?.dist?.integrity,
    attestations: (one ?? all?.versions?.[version])?.dist?.attestations?.url,
  }
}

export const npmStates = (names, version) => Promise.all(names.map((name) => npmState(name, version)))

export async function flutterVersions() {
  const all = await get(`${pubApi().replace(/\/?$/, '/')}packages/${FLUTTER}`)
  if (!all) throw new Error(`pub.dev does not know ${FLUTTER}. The release stops.`)
  return all.versions.map(({ version }) => version)
}

/** May `version` be given out as a new number? Used before the version commit and before a first publish. */
export function newNumberProblems(version, states, flutter) {
  const problems = []
  const used = states.filter((state) => state.used).map(({ name }) => name)
  if (used.length) problems.push(`npm already has ${version} of ${used.length} of ${states.length} packages: ${used.join(', ')}.`)
  if (flutter.includes(version)) problems.push(`pub.dev already has ${version} of ${FLUTTER}.`)
  const higher = [...states.map(({ latest }) => latest), ...flutter].filter((v) => isCalver(v) && compareCalver(v, version) > 0)
  if (higher.length) problems.push(`${version} is lower than ${higher.sort(compareCalver).at(-1)}, which is already published.`)
  return problems
}

/** Which packages a run publishes. `publish` wants none of them on npm; only `resume` accepts that some are. */
export function planPublish({ version, mode, states, flutter }) {
  if (mode !== 'publish' && mode !== 'resume') return { problems: [`"${mode}" is not a mode; use publish or resume.`], missing: [] }
  const missing = states.filter((state) => !state.used).map(({ name }) => name)
  if (mode === 'publish') {
    const problems = newNumberProblems(version, states, flutter)
    if (missing.length < states.length) problems.push('Only when an earlier run of this same release stopped halfway: start it with mode resume.')
    return { problems, missing }
  }
  const problems = []
  if (missing.length === states.length) problems.push(`npm has no package of ${version}, so there is nothing to resume. Use publish.`)
  const newer = states.filter(({ latest }) => isCalver(latest) && compareCalver(latest, version) > 0)
  if (newer.length && missing.length)
    problems.push(`${newer[0].name} is already at ${newer[0].latest}; resuming ${version} would move "latest" backwards.`)
  // The Flutter package goes out by hand. In a resumed release it may be there already, under the number that belongs to it.
  return { problems, missing }
}

/** The commit npm's provenance names for a published version, or null without provenance. */
export function commitOfProvenance(attestations) {
  for (const { predicateType, bundle } of attestations?.attestations ?? []) {
    if (predicateType !== 'https://slsa.dev/provenance/v1') continue
    const { predicate } = JSON.parse(Buffer.from(bundle.dsseEnvelope.payload, 'base64').toString('utf8'))
    const source = predicate.buildDefinition.resolvedDependencies?.find(({ uri }) =>
      uri.toLowerCase().startsWith(`git+https://github.com/${REPOSITORY.toLowerCase()}@`),
    )
    return source?.digest?.gitCommit ?? null
  }
  return null
}

/**
 * Did the part of the release that is on npm come from this commit? The provenance decides. A version without one (a registry other
 * than npm) has to be the same packed file.
 */
export async function originProblems(states, sha, integrities) {
  const problems = []
  for (const state of states.filter(({ used }) => used)) {
    if (!state.attestations && state.integrity && state.integrity === integrities.get(state.name)) continue
    const commit = state.attestations ? commitOfProvenance(await get(state.attestations)) : null
    if (commit !== sha)
      problems.push(`${state.name} on npm ${commit ? `was built from ${commit}` : 'does not prove its commit'}; this run is for ${sha}.`)
  }
  return problems
}

// ---- The command line

/** Prints the problems and ends the process, or returns when there are none. */
export function stopOn(problems, before = 'Nothing was published.') {
  if (!problems.length) return
  const [mark, newline] = process.env.GITHUB_ACTIONS ? ['::error::', '%0A'] : ['x ', '\n  ']
  for (const problem of problems) console.error(mark + problem.replaceAll('\n', newline))
  console.error(before)
  process.exit(1)
}
