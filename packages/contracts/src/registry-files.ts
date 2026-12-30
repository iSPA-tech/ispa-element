// The registry as files that an agent or a tool reads in two steps: a small index, then the detail of one component in one adapter.
// The files carry no version and no commit, so the stored copy (packages/contracts/registry) changes only when a component does.
// What was built from which commit and which versions is the manifest, written apart when a build asks for it.
import { createHash } from 'node:crypto'
import { existsSync, globSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { adapterNotes, exampleOf, examplesOf, sectionsOf, valueFacts } from './entry-facts.ts'
import { loadContract } from './index.ts'
import { loadMapping, mappedRows } from './mapping.ts'
import { COMPONENT_GROUPS, GROUP_ORDER } from './registry-groups.ts'
import { lookupOf } from './registry-lookup.ts'
import { setupOf } from './registry-setup.ts'
import { checksOf, statesOf } from './registry-states.ts'
import { buildRegistry, type RegistryEntry } from './registry.ts'
import { find, read, ROOT } from './workspace.ts'

const ADAPTERS = ['vue', 'react', 'svelte', 'html', 'astro', 'blade'] as const
type Adapter = (typeof ADAPTERS)[number]
export type RegistryFiles = Record<string, string>
/** `available`: found and its names were read. `unverified`: found, but the names could not all be read. `missing`: the adapter has none. */
export type Status = 'available' | 'unverified' | 'missing'

const manifestOf = (adapter: Adapter) => JSON.parse(readFileSync(path.join(ROOT, 'packages', adapter, adapter === 'blade' ? 'composer.json' : 'package.json'), 'utf8')) as { name: string; version?: string }

const WIDTH = 160
/** JSON with one entry to a line, and an object or a list on one line where it fits: half the bytes, and a change still shows as a line. */
function lines(value: unknown, indent = ''): string {
  const flat = JSON.stringify(value)
  if (typeof value !== 'object' || value === null || flat.length + indent.length <= WIDTH) return flat
  const deeper = `${indent} `
  const inner = Array.isArray(value)
    ? value.map((one) => lines(one, deeper))
    : Object.entries(value).filter(([, one]) => one !== undefined).map(([key, one]) => `${JSON.stringify(key)}:${lines(one, deeper)}`)
  const [open, close] = Array.isArray(value) ? '[]' : '{}'
  return `${open}\n${inner.map((one) => `${deeper}${one}`).join(',\n')}\n${indent}${close}`
}
/** The recipes of the core package: `@ispa-tech/element-css` has one stylesheet for each, by the name of its block. */
const recipes = new Set(find('packages/core/src/recipes/*.ts').flatMap((file) => [...read(file).matchAll(/\bblock: ['"]ispa-([a-z-]+)['"]/g)].map((one) => one[1]!)))
const text = (value: unknown) => `${lines(value)}\n`

function how(adapter: Adapter, name: string, place: RegistryEntry['availability'][Adapter], pack: string, scripted: boolean): { import: string | null; use: string | null; styles?: string | null } {
  if (!place) return { import: null, use: null }
  if ('export' in place) return { import: `import { ${place.export} } from '${pack}'`, use: `<${place.export}>` }
  // Blade: the tag, nothing to import.
  if (adapter !== 'html') return { import: null, use: `<${place.tag}>` }
  // Plain HTML: the script where a custom element exists or a listener of the document knows the class. The class comes from the
  // stylesheet that the css package builds from the recipe of that name, when there is one.
  const { tag, class: own } = place as { tag: string | null; class: string | null }
  const use = !tag ? `class="${own}"` : own && tag !== own && !scriptedWrapper(name, tag) ? `<${tag} class="${own}">` : `<${tag}>`
  return { import: tag || scripted ? `import '${pack}'` : null, use, styles: recipes.has(name) ? `@ispa-tech/element-css/${name}.css` : null }
}
/** Whether the tag stands around the element with the class, as `<ispa-dialog>` does, and does not have the class itself. */
const scriptedWrapper = (name: string, tag: string) => !find('packages/html/demo/*.html').some((file) => new RegExp(`<${tag}\\b[^>]*class="(?:[^"]*\\s)?ispa-${name}(?=[\\s"])`).test(read(file)))

/** Every file of the registry, by its path in the folder, as the exact text to store. */
export function registryFiles(registry: { components: RegistryEntry[] } = buildRegistry()): RegistryFiles {
  const packs = Object.fromEntries(ADAPTERS.map((adapter) => [adapter, manifestOf(adapter).name])) as Record<Adapter, string>
  const setups = Object.fromEntries(ADAPTERS.map((adapter) => [adapter, setupOf(adapter, packs[adapter])])) as Record<Adapter, ReturnType<typeof setupOf>>
  const files: RegistryFiles = {}
  const status = (component: RegistryEntry, adapter: Adapter): Status => {
    const api = component.adapters[adapter]
    return !api.available ? 'missing' : api.unverified ? 'unverified' : 'available'
  }
  const groupOf = (name: string) => Object.keys(COMPONENT_GROUPS).find((group) => COMPONENT_GROUPS[group]!.includes(name)) ?? null
  const usedBy = (name: string) => registry.components.filter((one) => one.related_components.includes(name)).map((one) => one.name)
  for (const component of registry.components)
    for (const adapter of ADAPTERS) {
      const api = component.adapters[adapter]
      const place = component.availability[adapter]
      const { status: maturity, aria } = loadContract(component.name)
      const parents = usedBy(component.name)
      const shown = how(adapter, component.name, place, packs[adapter], component.html_script.length > 0)
      const example = api.available ? exampleOf(component.name, adapter) : null
// The class where plain HTML has one: `<ispa-dialog>` is around a modal and a drawer.
      const mark = !place ? null : 'export' in place ? `<${place.export}` : 'class' in place && place.class ? place.class : `<${place.tag}`
      const examples = examplesOf(component.name, adapter, packs[adapter], example, mark)
      const signatures = component.signatures[adapter] ?? null
      const mapping = mappedRows(loadMapping(component.name), adapter, { api, signature: signatures, source: place?.file ?? null, example, contract: component })
      const checks = api.available ? checksOf(adapter, component.name, { api, signature: signatures!, styles: shown.styles ?? null }) : {}
      files[`${adapter}/${component.name}.json`] = text({
        schema: 1,
        name: component.name,
        adapter,
        group: groupOf(component.name),
        status: status(component, adapter),
        package: packs[adapter],
        adapters: ADAPTERS.filter((one) => status(component, one) !== 'missing'),
        ...shown,
        ...(adapter === 'html' && component.html_script.length && { script: component.html_script }),
        states: api.available
          ? statesOf(adapter, component.name, { api, signature: signatures!, import: [shown.import, shown.use, shown.styles ?? null], mapping, tested: example !== null, tag: Boolean(place && 'tag' in place && place.tag), checks })
          : { component: { state: 'unsupported', reason: api.reason } },
        ...(Object.keys(checks).length && { checks }),
        // The names of `api` and `signatures` are those of this adapter; those of `contract` below are the names of the contract, which are the Vue names.
        ...(api.available ? { source: place, api: { names_of: adapter, ...api }, signatures } : { reason: api.reason }),
        ...(mapping && { mapping }),
        ...(adapter === 'vue' && { exports: component.exports.vue }),
        // Only where the package gives more than the component, such as `confirm`.
        ...(adapter === 'react' && component.exports.react.some((one) => one.kind !== 'component') && { exports: component.exports.react }),
        ...valueFacts(component.name, adapter, api.available ? place!.file : undefined, component.props),
        ...(api.available && { setup: setups[adapter] }),
        example,
        ...((api.available || examples.gate) && { examples }),
        contract: { names_of: 'contract (as in Vue)', file: component.contract, published: `components/${component.name}.md`, status: maturity, sections: sectionsOf(component.name), summary: component.summary, props: component.props, events: component.events, slots: component.slots, keyboard: component.keyboard, aria, adapter_notes: adapterNotes(component.name, adapter) },
        deprecated: component.deprecated,
        dependencies: component.dependencies.filter((one) => one.adapter === null || one.adapter === adapter),
        ...(parents.length && { used_by: parents }),
      })
    }
  // The first thing to read. `index.json` says the same of each component with the status and the path written out, which is three times as long.
  files['catalog.json'] = text({
    schema: 1,
    // From the folder of this file.
    paths: { detail: '<adapter>/<component>.json', lookup: 'lookup.json', groups: 'groups.json', contract: '../components/<component>.md', entry_schema: '../registry-entry.schema.json', versions: '../registry-manifest.json' },
    adapters: Object.fromEntries(ADAPTERS.map((adapter) => [adapter, { package: packs[adapter], setup: setups[adapter] }])),
    groups: Object.fromEntries(
      Object.keys(COMPONENT_GROUPS).flatMap((group) => {
        const members = registry.components.filter((component) => groupOf(component.name) === group)
        return members.length
          ? [[group, Object.fromEntries(members.map((component) => [component.name, { summary: component.summary, in: ADAPTERS.filter((adapter) => status(component, adapter) !== 'missing').join(' ') }]))]]
          : []
      }),
    ),
  })
  // For a menu, such as that of the documentation site: the groups in their order, and nothing else.
  files['groups.json'] = text({ schema: 1, order: GROUP_ORDER, groups: Object.fromEntries(GROUP_ORDER.map((group) => [group, COMPONENT_GROUPS[group]!.filter((name) => registry.components.some((one) => one.name === name))])) })
  files['lookup.json'] = text(lookupOf(registry.components))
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
