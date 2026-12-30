// The coverage report is written from the stored registry: the same registry gives the same text, and a stored text of another one is found.
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'

const root = path.resolve(import.meta.dirname, '../../..')
const stored = path.join(root, 'packages/contracts/REGISTRY-COVERAGE.md')
const work = mkdtempSync(path.join(tmpdir(), 'registry-coverage-'))
const run = (...args: string[]) => spawnSync(process.execPath, [path.join(root, 'scripts/registry-coverage.mjs'), ...args], { encoding: 'utf8' })
afterAll(() => rmSync(work, { recursive: true, force: true }))

describe('the coverage report of the registry', () => {
  it('is the one of the stored registry', () => {
    const { status, stderr } = run('--check')
    expect(status, stderr).toBe(0)
  })

  it('comes out the same every time', () => {
    const again = path.join(work, 'again.md')
    run('--write', '--file', again)
    expect(readFileSync(again, 'utf8')).toBe(readFileSync(stored, 'utf8'))
  })

  it('fails the check where one number is another or the file is gone, and names the line', () => {
    const other = path.join(work, 'other.md')
    writeFileSync(other, readFileSync(stored, 'utf8').replace('| Components with a contract | 118 |', '| Components with a contract | 117 |'))
    expect(run('--check', '--file', other)).toMatchObject({ status: 1, stderr: expect.stringContaining('from line 13') })
    expect(run('--check', '--file', path.join(work, 'none.md')).status).toBe(1)
  })

  it('keeps what is there apart from what was compared', () => {
    const text = readFileSync(stored, 'utf8')
    expect(text).toContain('**Coverage is not correctness.**')
    const correct = text.slice(text.indexOf('## Correctness'), text.indexOf('## Details'))
    // Nothing compares the slots of Astro and Blade: that must read as nought, not as a dash or a full count.
    expect(correct).toMatch(/\| Names of slots \| (?:\d+ \/ \d+ \| ){3}none \| 0 \/ \d+ \| 0 \/ \d+ \|/)
  })
})
