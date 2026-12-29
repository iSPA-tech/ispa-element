#!/usr/bin/env node
/*
 * Names the Release workflow as the npm trusted publisher of every public package, or of the packages given as
 * arguments. For a person with 2FA, in a terminal: npm opens a page for the second factor, where "skip for the next
 * 5 minutes" lets the other packages through.
 *
 * Needed once per package, so before a release only when there is a new one. A package whose newest version came from
 * the workflow is left alone without a login; with nothing else to do the script ends there.
 *
 * Run it shortly before the first release of a package: npm drops an entry that has no successful publish within
 * 2 days. A dropped entry still occupies the package; --renew removes the old entry first.
 *
 * Usage: node scripts/npm-trust.mjs [--renew] [package...]
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

// `npm trust` needs npm 11.15 or later, which the local npm may not be.
const npm = (args, stdio) => spawnSync('npx', ['--yes', 'npm@11.21.3', 'trust', ...args], { stdio, encoding: 'utf8' })
const shown = (args) => npm(args, 'inherit').status === 0
const listed = (name) => npm(['list', name, '--json'], ['ignore', 'pipe', 'ignore'])

// The registry says without a login who published a version.
const published = async (name) => {
  const response = await fetch(`https://registry.npmjs.org/${name}/latest`)
  return response.ok && Boolean((await response.json())._npmUser?.trustedPublisher)
}

const args = process.argv.slice(2)
const renew = args.includes('--renew')
const named = args.filter((arg) => arg !== '--renew')
const root = path.resolve(import.meta.dirname, '../packages')
const names = readdirSync(root)
  .map((dir) => path.join(root, dir, 'package.json'))
  .filter((file) => existsSync(file))
  .map((file) => JSON.parse(readFileSync(file, 'utf8')))
  .filter((json) => !json.private && (!named.length || named.includes(json.name)))
  .map((json) => json.name)

const done = renew ? [] : (await Promise.all(names.map(async (name) => ((await published(name)) ? name : null)))).filter(Boolean)
for (const name of done) console.log(`${name}: published by the workflow, nothing to do`)
const open = names.filter((name) => !done.includes(name))
if (names.length && !open.length) process.exit(0)
if (open.length && spawnSync('npm', ['whoami'], { stdio: 'ignore' }).status !== 0) {
  console.error(`\nnpm is not signed in on this machine. Run "npm login" first, then this script again for: ${open.join(', ')}`)
  process.exit(1)
}

const failed = []
for (const name of open) {
  // npm asks for the second factor only when it owns the terminal, so a refused silent call is repeated in the open.
  let list = listed(name)
  if (list.status !== 0 && shown(['list', name])) list = listed(name)
  const ids = [...(list.stdout ?? '').matchAll(/"id": "([^"]+)"/g)].map((match) => match[1])

  if (list.status !== 0) failed.push(name)
  else if (ids.length && !renew) console.log(`${name}: has an entry, left alone`)
  else if (
    !ids.every((id) => shown(['revoke', name, '--id', id])) ||
    !shown(['github', name, '--file', 'release.yml', '--repo', 'iSPA-tech/ispa-element', '--allow-publish', '--yes'])
  )
    failed.push(name)
  await sleep(2000) // npm asks for a pause between calls
}

console.log(`\n${open.length - failed.length} of ${open.length} packages have an entry. npm drops a new one without a release within 2 days.`)
if (failed.length || !names.length) {
  console.error(`Not done: ${failed.join(', ') || 'no package matches'}`)
  process.exit(1)
}
