import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { REGISTRY_COMPONENTS } from '../src/registry.ts'
import { registryDrift, registryFiles, registryManifest, writeRegistry } from '../src/registry-files.ts'

const files = registryFiles()
const json = (name: string) => JSON.parse(files[name]!)
const stored = path.resolve(import.meta.dirname, '../registry')

describe('the registry as files', () => {
  it('has a small index that names a detail file for every component and adapter', () => {
    const index = json('index.json')
    expect(index.components.map((component: { name: string }) => component.name)).toEqual(REGISTRY_COMPONENTS)
    expect(Object.keys(index.adapters)).toEqual(['vue', 'react', 'svelte', 'html', 'astro', 'blade'])
    for (const component of index.components)
      for (const [adapter, place] of Object.entries(component.adapters as Record<string, { status: string; detail: string }>)) {
        expect(place.detail).toBe(`${adapter}/${component.name}.json`)
        expect(json(place.detail).status).toBe(place.status)
      }
    // `catalog.json` is the small one; this file keeps the shape of schema 1 for those who read it already.
    expect(files['index.json']!.length).toBeLessThan(75_000)
    expect(Object.keys(files).length).toBe(REGISTRY_COMPONENTS.length * 6 + ['catalog', 'groups', 'index', 'lookup'].length)
  })

  it('says how to install and import, per adapter', () => {
    expect(json('index.json').adapters.vue).toEqual({ package: '@ispa-tech/element-vue', manager: 'npm', install: 'npm install @ispa-tech/element-vue' })
    expect(json('index.json').adapters.blade).toEqual({ package: 'ispa-tech/element-blade', manager: 'composer', install: 'composer require ispa-tech/element-blade' })
    expect(json('vue/button.json')).toMatchObject({ status: 'available', import: "import { IButton } from '@ispa-tech/element-vue'", use: '<IButton>' })
    expect(json('react/button.json')).toMatchObject({ import: "import { IButton } from '@ispa-tech/element-react'" })
    expect(json('html/modal.json')).toMatchObject({ import: "import '@ispa-tech/element-html'", use: '<ispa-dialog>', styles: '@ispa-tech/element-css/modal.css' })
    // A class needs no script: it comes from the stylesheet of the css package.
    expect(json('html/pagination.json')).toMatchObject({ import: null, use: 'class="ispa-pagination"', styles: '@ispa-tech/element-css/pagination.css' })
    expect(json('html/form.json')).toMatchObject({ use: '<ispa-form>', styles: null })
    expect(json('blade/button.json')).toMatchObject({ import: null, use: '<x-ispa::button>' })
  })

  it('quotes the setup of each package from the README files', () => {
    const { adapters } = json('catalog.json')
    const readme = (file: string) => readFileSync(path.resolve(import.meta.dirname, '../../..', file), 'utf8')
    for (const [adapter, { setup }] of Object.entries(adapters as Record<string, { setup: { install: string[]; code: string[]; note?: string; source: string[] } }>)) {
      expect(setup.install.length, adapter).toBeGreaterThan(0)
      expect(setup.code.length + (setup.note ? 1 : 0), adapter).toBeGreaterThan(0)
      const texts = setup.source.map(readme).join('\n')
      for (const quote of [...setup.install, ...setup.code, ...(setup.note ? [setup.note] : [])]) expect(texts, adapter).toContain(quote)
    }
    expect(adapters.vue.setup.install).toEqual(['npm install --save-exact @ispa-tech/element-vue @ispa-tech/element-tokens dayjs'])
    expect(adapters.vue.setup.code[0]).toContain('@source "../node_modules/@ispa-tech/element-vue/dist"')
    expect(adapters.react.setup.install).toEqual(['npm install --save-exact @ispa-tech/element-react @ispa-tech/element-css'])
    // The main README leaves `alpinejs` out; the README of the package has it.
    expect(adapters.blade.setup.install).toEqual(['composer require ispa-tech/element-blade:<version>', 'npm install --save-exact alpinejs @ispa-tech/element-alpine@<version> @ispa-tech/element-tokens@<version>'])
    expect(files['catalog.json']).not.toContain('workspace:')
    expect(adapters.blade.setup.code.join('\n')).toContain('Alpine.plugin(IspaAlpine)')
  })

  it('says what is missing and what is not verified, and invents nothing', () => {
    // React has no form: the file says so and gives no import.
    expect(json('react/form.json')).toMatchObject({ status: 'missing', import: null, use: null, reason: 'packages/react/src/index.ts exports no IForm' })
    expect(json('react/form.json').api).toBeUndefined()
    expect(json('index.json').components.find((component: { name: string }) => component.name === 'form').adapters.react.status).toBe('missing')
    expect(json('html/form.json').status).toBe('unverified')
    expect(json('react/button.json').api.missing.props).toContain('nativeType')
  })

  it('carries no version and no commit, so that it changes only when the components do', () => {
    // `since` of a deprecation is a fact of the contract, not the version of this build.
    for (const text of Object.values(files)) expect(text).not.toMatch(/"version"|"commit"|"packages"/)
  })

  it('gives the same bytes on every run', () => {
    expect(registryFiles()).toEqual(files)
  })

  it('has a manifest of its own with the versions, the commit and a hash of every file', () => {
    const manifest = JSON.parse(registryManifest(files, { commit: 'abc123', dirty: false }))
    expect(manifest.source).toEqual({ commit: 'abc123', dirty: false })
    expect(manifest.packages['@ispa-tech/element-vue']).toMatch(/^\d{4}\.\d{1,2}\.\d{1,2}$/)
    expect(Object.keys(manifest.files)).toEqual(Object.keys(files).sort())
    expect(manifest.files['index.json']).toMatch(/^[0-9a-f]{64}$/)
  })

  it('matches the copy that is stored in the repository (run `pnpm registry` after a change of a component)', () => {
    expect(registryDrift(stored, files)).toEqual([])
  })

  it('finds a file that changed, one that is missing and one too many', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'registry-'))
    writeRegistry(dir, files)
    expect(registryDrift(dir, files)).toEqual([])
    writeFileSync(path.join(dir, 'vue/button.json'), readFileSync(path.join(dir, 'vue/button.json'), 'utf8').replace('"loading"', '"busy"'))
    writeFileSync(path.join(dir, 'vue/gone.json'), '{}\n')
    const without = Object.fromEntries(Object.entries(files).filter(([name]) => name !== 'react/table.json'))
    expect(registryDrift(dir, files)).toEqual(['vue/button.json: differs', 'vue/gone.json: not generated any more'])
    writeRegistry(dir, without)
    expect(registryDrift(dir, files)).toEqual(['react/table.json: not stored'])
  })
})
