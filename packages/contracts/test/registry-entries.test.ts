import { execFileSync } from 'node:child_process'
import { globSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { REGISTRY_COMPONENTS } from '../src/registry.ts'
import { registryFiles } from '../src/registry-files.ts'

const root = path.resolve(import.meta.dirname, '../../..')
const files = registryFiles()
const json = (name: string) => JSON.parse(files[name]!)
/** These have an example in every package that has the component. */
const WITH_EXAMPLE = ['button', 'input', 'select', 'table', 'form', 'form-item', 'modal', 'pagination', 'tag', 'checkbox', 'switch', 'textarea', 'date-picker', 'tabs', 'breadcrumb', 'card']
const ADAPTERS = ['vue', 'react', 'svelte', 'html', 'astro', 'blade']

describe('what a registry entry tells a reader', () => {
  it('has the tag component too', () => {
    expect(REGISTRY_COMPONENTS).toContain('tag')
  })

  it('gives the variant names that draw the same, as each package has them', () => {
    const muted = { prop: 'variant', value: 'muted', same_as: 'ghost' }
    expect(json('vue/button.json').aliases).toContainEqual(muted)
    expect(json('blade/button.json').aliases).toContainEqual(muted)
    expect(json('react/button.json').aliases).toContainEqual(muted)
    expect(json('react/button.json').aliases).toContainEqual({ prop: 'variant', value: 'neutral', same_as: 'default' })
    for (const adapter of ['svelte', 'astro']) expect(json(`${adapter}/button.json`).aliases).toEqual([])
    expect(json('vue/input.json').aliases).toEqual([])
  })

  it('lists the contract values that a package does not draw', () => {
    expect(json('vue/button.json').unsupported_values).toEqual({})
    expect(json('blade/button.json').unsupported_values).toEqual({})
    expect(json('react/button.json').unsupported_values.variant).toContain('gray')
    expect(json('react/button.json').unsupported_values.variant).not.toContain('muted')
    for (const adapter of ['svelte', 'astro']) expect(json(`${adapter}/button.json`).unsupported_values.variant).toEqual(expect.arrayContaining(['muted', 'neutral', 'tone-info', 'gray']))
  })

  it('does not name a prop that its source marks as internal', () => {
    // The source has it and marks it, or this test says nothing.
    expect(readFileSync(path.join(root, 'packages/vue/src/components/i-form.vue'), 'utf8')).toMatch(/@internal[^/]*\*\/\s*submitTimeout:/)
    expect(json('vue/form.json').api.props).toContain('errorSummary')
    for (const adapter of ADAPTERS) expect(files[`${adapter}/form.json`], adapter).not.toMatch(/submitTimeout|'timeout'/)
  })

  it('quotes what the contract says about that package', () => {
    expect(json('react/modal.json').contract.adapter_notes.join(' ')).toContain('onOk')
    expect(json('html/modal.json').contract.adapter_notes.join(' ')).toContain('no waiting state')
    expect(json('vue/tag.json').contract.adapter_notes).toEqual([])
  })

  it('carries every example that a package tests, as the file in that package, and none elsewhere', () => {
    const carried: string[] = []
    for (const name of REGISTRY_COMPONENTS)
      for (const adapter of ADAPTERS) {
        const detail = json(`${adapter}/${name}.json`)
        if (detail.example) carried.push(detail.example.file)
        else if (detail.status === 'missing' || !WITH_EXAMPLE.includes(name)) {
          expect(detail.example, `${adapter}/${name}`).toBeNull()
          continue
        }
        expect(detail.example.code, `${adapter}/${name}`).toBe(readFileSync(path.join(root, detail.example.file), 'utf8'))
        if (adapter === 'blade') expect(detail.example.code).toContain(`<x-ispa::${name}`)
        else if (adapter !== 'html') expect(detail.example.code, `${adapter}/${name}`).toMatch(new RegExp(`import \\{[^}]*\\b${detail.source.export}\\b[^}]*\\} from '${detail.package}'`))
        else expect(detail.example.code).toContain(detail.source.tag ? `<${detail.source.tag}` : detail.source.class)
      }
    // A file that no entry carries has a name that is not a component.
    expect(carried.sort()).toEqual(globSync('packages/{vue,react,svelte,html,astro}/test/examples/*', { cwd: root }).concat(globSync('packages/blade/tests/examples/*', { cwd: root })).sort())
  })
})

describe('the manifest of the registry', () => {
  const cli = path.join(import.meta.dirname, '../src/cli.ts')
  const manifest = (env: NodeJS.ProcessEnv) => {
    const dir = mkdtempSync(path.join(tmpdir(), 'manifest-'))
    // Run from a folder that is not the repository: the source is that of the package, not of the caller.
    execFileSync(process.execPath, [cli, 'registry', '--manifest', path.join(dir, 'manifest.json')], { cwd: dir, env })
    return JSON.parse(readFileSync(path.join(dir, 'manifest.json'), 'utf8'))
  }

  it('names the commit of the repository wherever it is run from', () => {
    const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim()
    expect(manifest(process.env).source.commit).toBe(head)
  }, 90_000)

  it('says that it does not know the commit without git', () => {
    expect(manifest({ PATH: '' }).source).toEqual({ commit: null, dirty: null })
  }, 90_000)

  it('is written when the package is packed, and is shipped with the registry', () => {
    const pack = JSON.parse(readFileSync(path.join(root, 'packages/contracts/package.json'), 'utf8'))
    expect(pack.scripts.prepack).toContain('registry --manifest registry-manifest.json')
    expect(pack.files).toEqual(expect.arrayContaining(['registry', 'registry-manifest.json']))
    for (const exports of [pack.exports, pack.publishConfig.exports])
      expect(exports).toMatchObject({ './registry/*': './registry/*', './registry-manifest.json': './registry-manifest.json' })
  })
})
