#!/usr/bin/env node
/*
 * Runs a whole release, and the ways it can go wrong, on this machine. Nothing leaves it: the packages go to a Verdaccio that this
 * script starts on 127.0.0.1 without a connection to npm, and a small server plays GitHub and pub.dev.
 *
 * It works in a clone of the last commit in a temporary folder and calls the same scripts, in the same order, as release.yml. What it
 * cannot show is GitHub itself: the trigger, the concurrency group and the trusted publishing.
 *
 * Usage: node scripts/release-rehearsal.mjs        needs the pnpm store of a finished `pnpm install`; about three minutes
 */
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

const VERSION = '2099.1.1'
const TAKEN = '2099.1.0' // on pub.dev only, as 2026.12.20 was
const REFUSED = '@ispa-tech/element-react' // the package the registry turns down in the partial publish

const base = mkdtempSync(path.join(tmpdir(), 'release-rehearsal-'))
const work = path.join(base, 'work')
const children = new Set()
const env = { ...process.env }
for (const name of Object.keys(env)) if (/^(GITHUB_|ACTIONS_|npm_|NODE_AUTH_TOKEN|NPM_)/i.test(name)) delete env[name]
env.npm_config_userconfig = path.join(base, 'npmrc')
env.GITHUB_REPOSITORY = 'iSPA-tech/ispa-element'
env.GITHUB_REF = 'refs/heads/v2'
writeFileSync(env.npm_config_userconfig, '')

/** Runs a command and returns its status and output. Asynchronous, because the two registries are played by this process. */
function run(command, args, { cwd = work, extra = {}, quiet = false } = {}) {
  return new Promise((done) => {
    const child = spawn(command, args, { cwd, env: { ...env, ...extra } })
    let output = ''
    child.stdout.on('data', (data) => (output += data))
    child.stderr.on('data', (data) => (output += data))
    child.on('close', (status) => {
      if (!quiet) {
        console.log(`$ ${[command, ...args].join(' ')}`)
        const lines = output.trim().split('\n').filter((line) => !line.startsWith('npm notice') && !line.startsWith('npm warn'))
        console.log(`${lines.map((line) => `    ${line}`).join('\n')}\n    exit ${status}`)
      }
      done({ status, output })
    })
  })
}

async function must(command, args, options) {
  const result = await run(command, args, { quiet: true, ...options })
  if (result.status !== 0) throw new Error(`${command} ${args.join(' ')} failed:\n${result.output.slice(-3000)}`)
  return result.output.trim()
}

let failures = 0
function expect(what, ok) {
  console.log(`  ${ok ? 'ok    ' : 'FAILED'} ${what}`)
  if (!ok) failures++
}
const title = (text) => console.log(`\n== ${text}`)

// GitHub and pub.dev.
const world = { checked: new Map(), flutter: [TAKEN] }
const fake = createServer((request, response) => {
  const url = new URL(request.url, 'http://x')
  const sha = url.searchParams.get('head_sha')
  const job = /actions\/runs\/(\d+)\/jobs$/.exec(url.pathname)
  const shas = [...world.checked.keys()]
  let answer = null
  if (url.pathname === '/pub/packages/ispa_element') answer = { versions: world.flutter.map((version) => ({ version })) }
  else if (url.pathname.endsWith('/actions/workflows/integrate.yml/runs'))
    answer = {
      workflow_runs: shas.includes(sha)
        ? [{ id: shas.indexOf(sha) + 1, head_sha: sha, event: 'push', head_branch: 'v2', path: '.github/workflows/integrate.yml' }]
        : [],
    }
  else if (job) {
    const head = shas[job[1] - 1]
    answer = { jobs: [{ name: 'verify / verify', head_sha: head, conclusion: world.checked.get(head) }] }
  }
  response.statusCode = answer ? 200 : 404
  response.end(JSON.stringify(answer ?? {}))
})
await new Promise((done) => fake.listen(0, '127.0.0.1', done))
env.GITHUB_API_URL = `http://127.0.0.1:${fake.address().port}`
env.RELEASE_PUB_API = `${env.GITHUB_API_URL}/pub`

let npm
const port = 4900 + Math.floor(Math.random() * 900)
/** Starts Verdaccio on `storage`; `refuse` names a package it does not take. */
async function registry(storage, refuse) {
  if (npm) {
    npm.kill()
    await new Promise((done) => npm.on('close', done))
    children.delete(npm)
  }
  const dir = path.join(base, storage)
  mkdirSync(dir, { recursive: true })
  const rule = (name, publish) => `  '${name}':\n    access: $all\n    publish: ${publish}\n`
  writeFileSync(
    path.join(dir, 'config.yaml'),
    `storage: ./packages\nauth:\n  htpasswd:\n    file: ./htpasswd\nuplinks: {}\npackages:\n${refuse ? rule(refuse, 'nobody') : ''}${rule('**', '$authenticated')}` +
      `log: { type: stdout, format: pretty, level: error }\n`,
  )
  npm = spawn('npx', ['--yes', 'verdaccio@6', '--config', path.join(dir, 'config.yaml'), '--listen', `127.0.0.1:${port}`], {
    env: { ...env, npm_config_userconfig: path.join(base, 'empty-npmrc') },
    stdio: 'ignore',
    detached: true,
  })
  const own = npm
  own.kill = () => process.kill(-own.pid) // npx and the server it started
  children.add(own)
  const url = `http://127.0.0.1:${port}/`
  for (let attempt = 0; ; attempt++) {
    if (attempt > 120) throw new Error('Verdaccio did not start')
    if (await fetch(`${url}-/ping`).then((r) => r.ok, () => false)) break
    await sleep(500)
  }
  const user = await fetch(`${url}-/user/org.couchdb.user:rehearsal`, {
    method: 'PUT',
    headers: {
      'content-type': 'application/json',
      // After a restart the user exists, and Verdaccio wants the password.
      authorization: `Basic ${Buffer.from('rehearsal:rehearsal').toString('base64')}`,
    },
    body: JSON.stringify({ name: 'rehearsal', password: 'rehearsal' }),
  }).then((r) => r.json())
  if (!user.token) throw new Error(`Verdaccio gave no token: ${JSON.stringify(user)}`)
  writeFileSync(env.npm_config_userconfig, `//127.0.0.1:${port}/:_authToken=${user.token}\n`)
  env.RELEASE_NPM_REGISTRY = url
}

const names = () => JSON.parse(readFileSync(path.join(base, 'good/release.json'), 'utf8')).packages.map(({ name }) => name)
/** What the registry has of the version: name → packument entry. */
async function onRegistry() {
  const found = new Map()
  for (const name of names()) {
    const response = await fetch(`${env.RELEASE_NPM_REGISTRY}${name.replace('/', '%2f')}/${VERSION}`)
    if (response.ok) found.set(name, await response.json())
  }
  return found
}

const git = (...args) => must('git', ['-c', 'user.name=rehearsal', '-c', 'user.email=rehearsal@example.com', ...args])
const guard = (sha, mode = 'publish', extra = {}) =>
  run('node', ['scripts/release-guard.mjs', 'release', '--version', VERSION, '--sha', sha, '--mode', mode], { extra: { GITHUB_SHA: sha, ...extra } })
const pack = (sha, dir) => run('node', ['scripts/publish.mjs', 'pack', '--version', VERSION, '--sha', sha, '--dir', path.join(base, dir)], { extra: { GITHUB_SHA: sha } })
const publish = (sha, dir, mode = 'publish', extra = {}) =>
  run('node', ['scripts/publish.mjs', 'publish', '--version', VERSION, '--sha', sha, '--dir', path.join(base, dir), '--mode', mode], { extra: { GITHUB_SHA: sha, ...extra } })
const refuses = (what, { status, output }, text) => expect(`${what}: refused, "${text}"`, status !== 0 && output.includes(text))

try {
  title('Preparation: a clone, install, build, an empty registry')
  await must('git', ['clone', '-q', path.resolve(import.meta.dirname, '..'), work], { cwd: base })
  await must('pnpm', ['install', '--frozen-lockfile', '--prefer-offline'])
  await must('pnpm', ['build'])
  await registry('registry-a')

  title('release-calver.mjs refuses a number that is taken or too low, and changes nothing')
  refuses('a number pub.dev has', await run('node', ['scripts/release-calver.mjs', TAKEN]), `pub.dev already has ${TAKEN}`)
  refuses('a lower number', await run('node', ['scripts/release-calver.mjs', '2098.12.5']), `lower than ${TAKEN}`)
  expect('the tree is unchanged', (await git('status', '--porcelain')) === '')

  title('An ordinary commit is not a release')
  const ordinary = await git('rev-parse', 'HEAD')
  world.checked.set(ordinary, 'success')
  refuses('the commit before the version commit', await guard(ordinary), `not ${VERSION}`)

  title('The version commit')
  expect('release-calver.mjs writes it', (await run('node', ['scripts/release-calver.mjs', VERSION], { quiet: true })).status === 0)
  await git('add', '-A')
  await git('commit', '-qm', `Version Packages (${VERSION})`)
  const sha = await git('rev-parse', 'HEAD')

  title('No publish without the checks of exactly this commit')
  refuses('checks not run', await guard(sha), 'The checks have not passed')
  world.checked.set(sha, 'failure')
  refuses('checks failed', await guard(sha), 'is failure')
  world.checked.set(sha, 'success')
  expect('checks passed: the guard agrees', (await guard(sha)).status === 0)

  title('Wrong SHA')
  refuses('another commit requested', await guard(ordinary, 'publish', { GITHUB_SHA: sha }), 'was requested')
  refuses('the run belongs to another commit', await guard(sha, 'publish', { GITHUB_SHA: ordinary }), 'The run was started for')
  refuses('another branch', await guard(sha, 'publish', { GITHUB_REF: 'refs/heads/main' }), 'The run was started on refs/heads/main')

  title('One package with another number')
  const edit = async (file, from, to) => {
    const at = path.join(work, file)
    const before = readFileSync(at, 'utf8')
    if (!before.includes(from)) throw new Error(`${file} has no ${from}`)
    writeFileSync(at, before.replace(from, to))
    await git('commit', '-qam', 'broken')
    const broken = await git('rev-parse', 'HEAD')
    world.checked.set(broken, 'success')
    return broken
  }
  let broken = await edit('packages/html/package.json', `"version": "${VERSION}"`, `"version": "${TAKEN}"`)
  refuses('guard', await guard(broken), `element-html has version ${TAKEN}`)
  refuses('pack', await pack(broken, 'bad-version'), `element-html has version ${TAKEN}`)
  await git('reset', '-q', '--hard', sha)

  title('A pin that is not exact')
  broken = await edit('packages/vue/package.json', '"@ispa-tech/element-core": "workspace:*"', '"@ispa-tech/element-core": "workspace:^"')
  refuses('guard', await guard(broken), 'which is not exact')
  refuses('pack', await pack(broken, 'bad-pin'), 'which is not exact')
  await git('reset', '-q', '--hard', sha)

  title('A clean publish')
  expect('pack', (await pack(sha, 'good')).status === 0)
  refuses('the real npm from this machine', await publish(sha, 'good', 'publish', { RELEASE_NPM_REGISTRY: '' }), 'only from the workflow release.yml')
  expect('the registry is still empty', (await onRegistry()).size === 0)
  expect('publish', (await publish(sha, 'good')).status === 0)
  let there = await onRegistry()
  const all = names().length
  expect(`${there.size} of ${all} packages are there`, there.size === all)
  const pins = [...there.values()].flatMap((json) =>
    Object.entries({ ...json.dependencies, ...json.peerDependencies }).filter(([name]) => there.has(name)).map(([, range]) => range),
  )
  expect(`all ${pins.length} internal pins are exactly ${VERSION}`, pins.length > 0 && pins.every((range) => range === VERSION))

  title('Version collision')
  refuses('guard', await guard(sha), `npm already has ${VERSION} of ${all} of ${all}`)
  refuses('publish', await publish(sha, 'good'), `npm already has ${VERSION}`)
  refuses('release-calver.mjs', await run('node', ['scripts/release-calver.mjs', VERSION]), `npm already has ${VERSION}`)
  const again = await publish(sha, 'good', 'resume')
  expect('resume of a complete release publishes nothing', again.status === 0 && again.output.includes('0 to publish'))
  const tag = (name) => run('node', ['scripts/release-guard.mjs', 'tag', '--tag', name, '--sha', sha], { extra: { GITHUB_SHA: sha } })
  expect('the tag of the complete release may reach the Blade mirror', (await tag(`v${VERSION}`)).status === 0)
  refuses('a tag of another number', await tag('v2099.1.2'), 'not 2099.1.2')

  title(`Partial publish: a new registry that refuses ${REFUSED}`)
  await registry('registry-b', REFUSED)
  refuses('resume without anything published', await publish(sha, 'good', 'resume'), 'nothing to resume')
  const partial = await publish(sha, 'good')
  refuses('publish stops', partial, `npm refused ${REFUSED}`)
  expect('it says how to go on, with the same number', partial.output.includes('mode resume. Do not raise the number.'))
  const first = await onRegistry()
  expect(`${first.size} of ${all} packages are there`, first.size > 0 && first.size < all && !first.has(REFUSED))
  refuses('the tag of an incomplete release', await tag(`v${VERSION}`), 'Finish that release first')

  title('Resume')
  await registry('registry-b')
  refuses('a second "publish"', await publish(sha, 'good'), `npm already has ${VERSION} of ${first.size} of ${all}`)
  const other = await edit('packages/core/package.json', '"type": "module"', '"type": "module",\n  "keywords": ["changed"]')
  await pack(other, 'other-commit')
  refuses('a resume from another commit', await publish(other, 'other-commit', 'resume'), 'does not prove its commit')
  await git('reset', '-q', '--hard', sha)
  expect('the guard agrees to a resume', (await guard(sha, 'resume')).status === 0)
  // The same files again. A new run on GitHub packs anew, and there the provenance on npm proves the commit; Verdaccio has none, and a
  // second pack is not always the same file, because pnpm writes the internal
  // dependencies in package.json in changing order.
  const resumed = await publish(sha, 'good', 'resume')
  expect(`only the ${all - first.size} missing packages go out`, resumed.status === 0 && resumed.output.includes(`${all - first.size} to publish`))
  there = await onRegistry()
  expect(`${there.size} of ${all} packages are there`, there.size === all)
  expect('the first ones were not touched', [...first].every(([name, json]) => there.get(name).dist.integrity === json.dist.integrity))
} catch (error) {
  console.error(error)
  failures++
} finally {
  for (const child of children) child.kill()
  fake.close()
  rmSync(base, { recursive: true, force: true })
}
console.log(failures ? `\n${failures} expectations failed.` : '\nThe rehearsal passed. Nothing left this machine.')
process.exitCode = failures ? 1 : 0
