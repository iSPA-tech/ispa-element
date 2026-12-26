#!/usr/bin/env node
// In the workspace this runs as TypeScript through Node's built-in type stripping (Node >= 24); published, it is dist/cli.js.
import { globSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { ContractError, DEFAULT_DIR, listContracts, loadContract, renderHeader } from './index.ts'
import { buildRegistry, inWorkspace } from './registry.ts'

const USAGE = `Usage:
  contracts check [dir]                      validate every contract
  contracts headers --check|--write <glob>   compare or write each component file's first comment
                                             (component id = kebab-case file name without the "i-" tag prefix,
                                              e.g. i-stat-tile.vue or StatTile.vue -> stat-tile)
  contracts registry [--out <file>]          print or write the component registry as JSON (needs the workspace)`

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

function registry(out?: string): number {
  if (!inWorkspace()) {
    console.error('contracts registry reads the adapter sources and runs in the iSPA Element repository only.')
    return 1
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
else if (cmd === 'registry' && (!rest.length || (rest.length === 2 && rest[0] === '--out'))) code = registry(rest[1])
else {
  console.error(USAGE)
  code = 2
}
// Not process.exit: it cuts a long output to a pipe.
process.exitCode = code
