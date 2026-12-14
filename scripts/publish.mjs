#!/usr/bin/env node
/*
 * Publishes the public packages that are not on npm yet. A prerelease version (`2.0.0-next.N`) goes to dist-tag
 * `next`; a CalVer stable version (`YYYY.M.N`, spec 11b) goes to `latest`. All public packages share one mode, so
 * the first one decides; a mix stops the run.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const versions = readdirSync(path.join(root, 'packages'))
  .map((dir) => path.join(root, 'packages', dir, 'package.json'))
  .filter((file) => existsSync(file))
  .map((file) => JSON.parse(readFileSync(file, 'utf8')))
  .filter((json) => !json.private)
  .map((json) => json.version)

const prerelease = versions.map((v) => v.includes('-'))
if (new Set(prerelease).size > 1) {
  console.error(`Mixed prerelease and stable versions: ${versions.join(', ')}`)
  process.exit(1)
}
const tag = prerelease[0] ? 'next' : 'latest'
console.log(`Publishing on dist-tag ${tag}`)
execFileSync('pnpm', ['-r', 'publish', '--tag', tag, '--access', 'public', '--no-git-checks'], { cwd: root, stdio: 'inherit' })
