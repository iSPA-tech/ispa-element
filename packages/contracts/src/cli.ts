#!/usr/bin/env node
// In the workspace this runs as TypeScript through Node's built-in type stripping (Node >= 24); published, it is dist/cli.js.
import { globSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { ContractError, DEFAULT_DIR, listContracts, loadContract, renderHeader } from './index.ts'
import { execFileSync } from 'node:child_process'
import { buildRegistry, inWorkspace } from './registry.ts'
import { registryDrift, registryFiles, registryManifest, writeRegistry } from './registry-files.ts'

const USAGE = `Usage:
  contracts check [dir]                      validate every contract
  contracts headers --check|--write <glob>   compare or write each component file's first comment
                                             (component id = kebab-case file name without the "i-" tag prefix,
                                              e.g. i-stat-tile.vue or StatTile.vue -> stat-tile)
  contracts registry [--out <file>]          print or write the component registry as JSON (needs the workspace)
  contracts registry --dir <dir>             write it as files: index.json and <adapter>/<component>.json
  contracts registry --check <dir>           compare the files in <dir> with what would be written now
  contracts registry --manifest <file>       write what the files were built from: versions, commit, a hash of each file`

const kebab = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase().replace(/^i-/, '')
const FIRST_COMMENT = /^\s*<!--[\s\S]*?-->/

function check(dir: string): number {
  try {
    const all = listContracts(dir)
    console.log(`${all.length} contract(s) valid`)
    return 0
  } catch (e) {
    if (e instanceof ContractError) {
      console.error(e.message)
      return 1
    }
    throw e
  }
}

function headers(mode: '--check' | '--write', pattern: string): number {
  const files = globSync(pattern)
  if (!files.length) {
    console.error(`No files match ${pattern}`)
    return 1
  }
  let bad = 0
  for (const file of files) {
    const id = kebab(path.basename(file, path.extname(file)))
    let header: string
    try {
      header = renderHeader(loadContract(id, DEFAULT_DIR))
    } catch (e) {
      console.error(`${file}: ${(e as Error).message}`)
      bad++
      continue
    }
    const text = readFileSync(file, 'utf8')
    const current = text.match(FIRST_COMMENT)?.[0].trim()
    if (current === header) continue
    if (mode === '--write') {
      writeFileSync(file, current ? text.replace(FIRST_COMMENT, header) : `${header}\n${text}`)
      console.log(`${file}: header written`)
    } else {
      console.error(`${file}: header is missing or out of date`)
      bad++
    }
  }
  return bad ? 1 : 0
}

/** The commit the working tree is at, and whether it has changes; null when git cannot say. */
function gitSource(): { commit: string | null; dirty: boolean | null } {
  try {
    // The repository of this package, not of the folder the command is run from.
    const git = (...args: string[]) => execFileSync('git', ['-C', DEFAULT_DIR, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
    return { commit: git('rev-parse', 'HEAD'), dirty: git('status', '--porcelain') !== '' }
  } catch {
    return { commit: null, dirty: null }
  }
}

function registry(out?: string, mode = '--out'): number {
  if (!inWorkspace()) {
    console.error('contracts registry reads the adapter sources and runs in the iSPA Element repository only.')
    return 1
  }
  if (mode === '--dir') {
    const files = registryFiles()
    writeRegistry(out!, files)
    console.log(`${Object.keys(files).length} registry file(s) written to ${out}`)
    return 0
  }
  if (mode === '--check') {
    const drift = registryDrift(out!)
    for (const line of drift) console.error(line)
    if (drift.length) console.error(`The stored registry in ${out} is out of date: write it again with "contracts registry --dir ${out}".`)
    else console.log('The stored registry is up to date')
    return drift.length ? 1 : 0
  }
  if (mode === '--manifest') {
    writeFileSync(out!, registryManifest(registryFiles(), gitSource()))
    return 0
  }
  const json = `${JSON.stringify(buildRegistry(), null, 2)}\n`
  if (out) writeFileSync(out, json)
  else process.stdout.write(json)
  return 0
}

const [cmd, ...rest] = process.argv.slice(2)
let code: number
if (cmd === 'check') code = check(rest[0] ?? DEFAULT_DIR)
else if (cmd === 'headers' && (rest[0] === '--check' || rest[0] === '--write') && rest[1]) code = headers(rest[0], rest[1])
else if (cmd === 'registry' && (!rest.length || (rest.length === 2 && ['--out', '--dir', '--check', '--manifest'].includes(rest[0]!)))) code = registry(rest[1], rest[0])
else {
  console.error(USAGE)
  code = 2
}
// Not process.exit: it cuts a long output to a pipe.
process.exitCode = code
