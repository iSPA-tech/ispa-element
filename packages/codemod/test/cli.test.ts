import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const cli = path.resolve(import.meta.dirname, '../src/cli.ts')
const fixtures = path.resolve(import.meta.dirname, 'fixtures')
const run = (...args: string[]) => execFileSync(process.execPath, [cli, ...args], { encoding: 'utf8' })

describe('element-codemod CLI', () => {
  it('prints an inventory of a folder', () => {
    const inventory = JSON.parse(run('inventory', fixtures, '--tag', 'a-tag,a-button'))
    expect(inventory['a-tag']).toEqual({ count: 1, files: 1, attributes: { closable: 1, color: 1 }, events: { click: 1, close: 1 }, slots: { default: 1, icon: 1 } })
    expect(inventory['a-button'].attributes).toEqual({ type: 2 })
  })

  it('rewrites with the real contracts, and a dry run writes nothing', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'ispa-codemod-'))
    cpSync(path.join(fixtures, 'empty.vue'), path.join(dir, 'empty.vue'))
    const before = readFileSync(path.join(dir, 'empty.vue'), 'utf8')

    expect(run('rewrite', dir, '--dry-run')).toContain('Dry run: nothing was written. 1 file(s) read, 1 changed, 1 rewrite(s), 1 left for a person.')
    expect(readFileSync(path.join(dir, 'empty.vue'), 'utf8')).toBe(before)

    const report = path.join(dir, 'report.json')
    run('rewrite', dir, '--report', report)
    const after = readFileSync(path.join(dir, 'empty.vue'), 'utf8')
    expect(after).toContain('<i-empty description="No posts yet"><template #action>')
    // The second one uses a prop the empty contract lists as unsupported, so it is untouched and reported.
    expect(after).toContain('<a-empty :image="simpleImage" />')
    expect(JSON.parse(readFileSync(report, 'utf8'))).toEqual([
      { file: path.join(dir, 'empty.vue'), line: 5, tag: 'a-empty', reason: 'unsupported prop "image" (listed in the contract)' },
    ])
  })
})
