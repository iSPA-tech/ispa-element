import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { expect, it } from 'vitest'

it('builds the stylesheet in a folder with a space and an accent in its path', () => {
  const html = path.resolve(import.meta.dirname, '..')
  const temp = realpathSync(mkdtempSync(path.join(tmpdir(), 'ispa build é ')))
  try {
    for (const dir of ['scripts', 'src', 'dist', 'node_modules/@ispa-tech/element-css']) mkdirSync(path.join(temp, dir), { recursive: true })
    for (const file of ['scripts/build-css.ts', 'src/element.css']) copyFileSync(path.join(html, file), path.join(temp, file))
    writeFileSync(path.join(temp, 'package.json'), '{ "type": "module" }')
    writeFileSync(path.join(temp, 'node_modules/@ispa-tech/element-css/package.json'), '{ "name": "@ispa-tech/element-css", "exports": { "./*.css": "./*.css" } }')
    writeFileSync(path.join(temp, 'node_modules/@ispa-tech/element-css/all.css'), '.ispa-sample { color: red }')
    symlinkSync(realpathSync(path.join(html, 'node_modules/lightningcss')), path.join(temp, 'node_modules/lightningcss'))
    execFileSync(process.execPath, ['scripts/build-css.ts'], { cwd: temp, stdio: 'pipe' })
    expect(readFileSync(path.join(temp, 'dist/element.css'), 'utf8')).toContain('.ispa-sample{color:red}')
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})
