// The registry as files that an agent or a tool reads in two steps: a small index, then the detail of one component in one adapter.
// The files carry no version and no commit, so the stored copy (packages/contracts/registry) changes only when a component does.
// What was built from which commit and which versions is the manifest, written apart when a build asks for it.
import { createHash } from 'node:crypto'
import { existsSync, globSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { adapterNotes, exampleOf, valueFacts } from './entry-facts.ts'
import { DEFAULT_DIR } from './index.ts'
import { buildRegistry, type RegistryEntry } from './registry.ts'

const ROOT = path.resolve(DEFAULT_DIR, '../../..')
const ADAPTERS = ['vue', 'react', 'svelte', 'html', 'astro', 'blade'] as const
type Adapter = (typeof ADAPTERS)[number]
export type RegistryFiles = Record<string, string>
/** `available`: found and its names were read. `unverified`: found, but the names could not all be read. `missing`: the adapter has none. */
export type Status = 'available' | 'unverified' | 'missing'

const manifestOf = (adapter: Adapter) => JSON.parse(readFileSync(path.join(ROOT, 'packages', adapter, adapter === 'blade' ? 'composer.json' : 'package.json'), 'utf8')) as { name: string; version?: string }
const text = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`

function how(adapter: Adapter, name: string, place: RegistryEntry['availability'][Adapter], pack: string): { import: string | null; use: string | null; styles?: string | null } {
  if (!place) return { import: null, use: null }
  if ('export' in place) return { import: `import { ${place.export} } from '${pack}'`, use: `<${place.export}>` }
  // Blade: the tag, nothing to import.
  if (adapter !== 'html') return { import: null, use: `<${place.tag}>` }
  // Plain HTML: the script only where a custom element exists; a class comes from the stylesheet that the css package builds from the
  // recipe of that name, when there is one.
  const sheet = existsSync(path.join(ROOT, 'packages/core/src/recipes', `${name}.ts`)) ? `@ispa-tech/element-css/${name}.css` : null
  return { import: place.tag ? `import '${pack}'` : null, use: place.tag ? `<${place.tag}>` : `class="${(place as { class: string | null }).class}"`, styles: sheet }
}

/** Every file of the registry, by its path in the folder, as the exact text to store. */
export function registryFiles(registry: { components: RegistryEntry[] } = buildRegistry()): RegistryFiles {
  const packs = Object.fromEntries(ADAPTERS.map((adapter) => [adapter, manifestOf(adapter).name])) as Record<Adapter, string>
  const files: RegistryFiles = {}
  const status = (component: RegistryEntry, adapter: Adapter): Status => {
    const api = component.adapters[adapter]
    return !api.available ? 'missing' : api.unverified ? 'unverified' : 'available'
  }
  for (const component of registry.components)
    for (const adapter of ADAPTERS) {
      const api = component.adapters[adapter]
      const place = component.availability[adapter]
      files[`${adapter}/${component.name}.json`] = text({
        schema: 1,
        name: component.name,
        adapter,
        status: status(component, adapter),
        package: packs[adapter],
        ...how(adapter, component.name, place, packs[adapter]),
        ...(api.available ? { source: place, api } : { reason: api.reason }),
        ...(adapter === 'vue' && { exports: component.exports.vue }),
        ...valueFacts(component.name, adapter, api.available ? place!.file : undefined, component.props),
        example: api.available ? exampleOf(component.name, adapter) : null,
        // The names of the contract are the Vue names; `api` above holds this adapter's own, and what it lacks.
        contract: { file: component.contract, summary: component.summary, props: component.props, events: component.events, slots: component.slots, keyboard: component.keyboard, adapter_notes: adapterNotes(component.name, adapter) },
        deprecated: component.deprecated,
        dependencies: component.dependencies.filter((one) => one.adapter === null || one.adapter === adapter),
      })
    }
  files['index.json'] = text({
    schema: 1,
    adapters: Object.fromEntries(
      ADAPTERS.map((adapter) => [
        adapter,
        { package: packs[adapter], manager: adapter === 'blade' ? 'composer' : 'npm', install: `${adapter === 'blade' ? 'composer require' : 'npm install'} ${packs[adapter]}` },
      ]),
    ),
    components: registry.components.map((component) => ({
      name: component.name,
      summary: component.summary,
      adapters: Object.fromEntries(ADAPTERS.map((adapter) => [adapter, { status: status(component, adapter), detail: `${adapter}/${component.name}.json` }])),
    })),
  })
  return files
}

/** What the files were built from: the versions of the packages, the commit, and a hash of each file. */
export function registryManifest(files: RegistryFiles, source: { commit: string | null; dirty: boolean | null }): string {
  const contracts = JSON.parse(readFileSync(path.join(ROOT, 'packages/contracts/package.json'), 'utf8')) as { name: string; version: string }
  const packages: Record<string, string | null> = { [contracts.name]: contracts.version }
  // The Blade package has no version in its composer.json: it is released under the tag of the same number.
  for (const adapter of ADAPTERS) packages[manifestOf(adapter).name] = manifestOf(adapter).version ?? null
  return text({
    schema: 1,
    source,
    packages,
    files: Object.fromEntries(Object.keys(files).sort().map((name) => [name, createHash('sha256').update(files[name]!).digest('hex')])),
  })
}

const storedIn = (dir: string) => (existsSync(dir) ? globSync('**/*.json', { cwd: dir }).map((file) => file.split(path.sep).join('/')).sort() : [])

/** Writes the files to a folder and removes a registry file that is not generated any more. */
export function writeRegistry(dir: string, files: RegistryFiles = registryFiles()): void {
  for (const stale of storedIn(dir)) if (!(stale in files)) rmSync(path.join(dir, stale))
  for (const [name, content] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(dir, name)), { recursive: true })
    writeFileSync(path.join(dir, name), content)
  }
}

/** How a stored folder differs from what would be generated now; empty when it is up to date. */
export function registryDrift(dir: string, files: RegistryFiles = registryFiles()): string[] {
  const stored = storedIn(dir)
  return [
    ...Object.keys(files).sort().flatMap((name) => (!stored.includes(name) ? [`${name}: not stored`] : readFileSync(path.join(dir, name), 'utf8') === files[name] ? [] : [`${name}: differs`])),
    ...stored.filter((name) => !(name in files)).map((name) => `${name}: not generated any more`),
  ]
}
