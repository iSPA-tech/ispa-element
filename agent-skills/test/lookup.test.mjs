import assert from 'node:assert/strict'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { test } from 'node:test'
import { contractsCopy, current, lookup, project, published, publishedVersion, put, version, withoutStates, builtModules, repo } from './helpers.mjs'

const ok = (root, ...args) => {
  const result = lookup(root, ...args)
  assert.equal(result.code, 0, result.err + result.out)
  return result.out
}

// --- The newer registry (catalog.json) ---

const vue = project({ adapters: { vue: version } })
const react = project({ adapters: { react: version } })

test('new registry: adapters names the catalog and the installed number', () => {
  const out = ok(vue, 'adapters')
  assert.ok(out.includes(`@ispa-tech/element-vue ${version}`))
  assert.match(out, /registry: \d{3} components \(catalog\.json\)/)
  assert.ok(!out.includes('WARNING'))
})

test('new registry: list is names by group, and summaries only for a group or a word', () => {
  const all = ok(vue, 'list')
  assert.match(all, /^Data entry: .*\bform\b/m)
  assert.ok(all.length < 4000, String(all.length))
  assert.match(ok(vue, 'list', '--group', 'Feedback'), /^drawer \[in\] Panel/m)
  assert.match(ok(vue, 'list', '--grep', 'slides in from an edge'), /^drawer /m)
  assert.match(ok(vue, 'list', '--grep', 'data entry'), /^input /m)
  assert.match(ok(react, 'list'), /more components are not in react \(status missing\)/)
})

test('new registry: aliases and capabilities are searched when an entry has them', () => {
  const contracts = contractsCopy((dir) => {
    const file = join(dir, 'registry/catalog.json')
    const catalog = JSON.parse(readFileSync(file, 'utf8'))
    Object.assign(catalog.groups.Feedback.drawer, { aliases: ['offcanvas'], capabilities: ['side-panel'] })
    writeFileSync(file, JSON.stringify(catalog))
  })
  const root = project({ adapters: { vue: version }, contracts })
  assert.match(ok(root, 'list', '--grep', 'side-panel'), /^drawer /m)
  assert.match(ok(root, 'show', 'offcanvas'), /^drawer \(vue\)/m)
})

test('new registry: a known component and adapter are read without the catalog or the index', () => {
  const contracts = contractsCopy((dir) => {
    for (const name of ['catalog.json', 'index.json']) writeFileSync(join(dir, 'registry', name), 'not json')
  })
  assert.match(ok(project({ adapters: { vue: version }, contracts }), 'show', 'modal'), /^modal \(vue\) available/m)
})

test('new registry: show prints the types the adapter itself has', () => {
  const inVue = ok(vue, 'show', 'IForm')
  assert.match(inVue, /layout: FormLayout = 'horizontal'$/m)
  assert.match(inVue, /FormLayout = 'horizontal' \| 'vertical' \| 'inline'/)
  assert.match(inVue, /@finish-failed: \(info: ValidateErrorInfo\) => void/)
  const inReact = ok(react, 'show', 'drawer')
  assert.match(inReact, /open \(required\): boolean/)
  assert.match(inReact, /onClose: \(\) => void/)
  assert.match(inReact, /NO react NAME .*: props modelValue/)
})

test('show keeps the Vue-style contract apart: it is printed only on request and names its source', () => {
  const own = ok(react, 'show', 'modal')
  assert.ok(!own.includes('CONTRACT') && !own.includes('key Escape'), own)
  assert.match(own, /contract \(Vue-style, separate\): --contract \(allowed values of okType, keys\); --notes/)
  const asked = ok(react, 'show', 'modal', '--contract')
  assert.match(asked, /^CONTRACT .*modal\.md \(Vue-style API shared by all adapters; NOT the declarations of react\):/m)
  assert.match(asked, /key Escape/)
  assert.ok(!asked.includes('props:'), asked)
  assert.match(ok(vue, 'show', 'button', '--contract'), /variant: default \| /)
  assert.match(ok(vue, 'show', 'button', '--section', 'events'), /CONTRACT [\s\S]*\["click"/)
})

test('show: --only, --prop and --compact return a part', () => {
  const all = ok(react, 'show', 'modal')
  const some = ok(react, 'show', 'modal', '--only', 'events')
  assert.match(some, /^events: onAfterOpenChange/m)
  assert.ok(!some.includes('props') && some.length < all.length / 3, some)
  assert.match(ok(react, 'show', 'modal', '--prop', 'open'), /open \(required\): boolean/)
  assert.match(ok(react, 'show', 'modal', '--prop', 'modelValue'), /not listed for react: unknown\. Read .*i-modal\.d\.ts/)
  const compact = ok(react, 'show', 'modal', '--compact')
  assert.match(compact, /^props: .*open\*.*width=520/m)
  assert.ok(compact.length < all.length * 0.85, `${compact.length} of ${all.length}`)
  assert.equal(lookup(react, 'show', 'modal', '--only', 'styles').code, 2)
})

/** A copy of the registry in which one entry carries the given verification states. */
const withStates = (path, states) => contractsCopy((dir) => {
  const file = join(dir, 'registry', path)
  writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, 'utf8')), states }))
})

test('states: partial and unknown say what to read first, unsupported and not_applicable are said', () => {
  const contracts = withStates('react/modal.json', { props: { state: 'partial' }, events: { state: 'extracted' }, slots: { state: 'unsupported' }, methods: { state: 'not_applicable' }, models: { state: 'unknown', reason: 'not looked at' }, example: { state: 'extracted' } })
  const out = ok(project({ adapters: { react: version }, contracts }), 'show', 'modal')
  assert.match(out, /^READ FIRST \(props partial, two-way unknown\): node_modules\/@ispa-tech\/element-react\/dist\/components\/i-modal\.d\.ts before/m)
  assert.match(out, /^events \(extracted\): /m)
  assert.match(out, /^slots: UNSUPPORTED on react: do not use it; tell the user\./m)
  assert.match(out, /^methods: not applicable/m)
  assert.match(out, /^two-way: not compared \/ unknown/m)
  assert.match(out, /tested example.*\) \[extracted/)
})

test('an empty list without a state is never shown as none', () => {
  const out = ok(project({ blade: version, contracts: withoutStates('blade/table.json') }), 'show', 'table')
  assert.match(out, /^events: not compared \/ unknown \(not listed is not the same as none\)/m)
  assert.ok(!/: none( listed)?$/m.test(out.replace(/^example: none$/m, '')), out)
})

test('a function that the package exports without an entry is named with the file to read', () => {
  const root = project({ adapters: { vue: version } })
  put(root, 'node_modules/@ispa-tech/element-vue/dist/index.d.ts', "export { IModal, useSomething } from './x';\n")
  assert.match(ok(root, 'show', 'useSomething'), /useSomething \(vue\): exported by .*not compared \/ unknown\.\nREAD FIRST: .*index\.d\.ts/)
})

test('check: an event or a Blade name is an error only when the registry confirms the list', () => {
  const source = '<x-ispa::modal id="a" ok-fom="f" x-on:ispa-saved="go()" />\n'
  const plain = project({ blade: version, contracts: withoutStates('blade/modal.json') })
  put(plain, 'a.blade.php', source)
  const before = lookup(plain, 'check', 'a.blade.php')
  assert.equal(before.code, 0, before.out)
  assert.match(before.out, / UNKNOWN <x-ispa::modal> has no prop "ok-fom"/)
  assert.match(before.out, / UNKNOWN <x-ispa::modal> lists no "ispa-saved" event/)
  const confirmed = project({ blade: version })
  put(confirmed, 'a.blade.php', source)
  const after = lookup(confirmed, 'check', 'a.blade.php')
  assert.equal(after.code, 1, after.out)
  assert.match(after.out, / ERROR <x-ispa::modal> has no prop "ok-fom"/)
  assert.match(after.out, / ERROR <x-ispa::modal> lists no "ispa-saved" event/)
})

test('a package without the component: status missing', () => {
  const out = ok(react, 'show', 'form')
  assert.match(out, /^form \(react\) missing/m)
  assert.match(out, /MISSING: react does not have form \(.*exports no IForm\)\. Do not write it; `find "form"`/)
})

test('an API that was not read: not_read and unverified say unknown and name the declarations', () => {
  assert.match(ok(vue, 'show', 'code-block'), /UNKNOWN \(the registry could not read it; do not guess, read `types code-block`\): the slots/)
  const html = project({ adapters: { html: version } })
  assert.match(ok(html, 'show', 'drawer'), /UNVERIFIED: names come from demo markup/)
})

test('new registry: setup prints the steps of the installed adapter', () => {
  assert.match(ok(vue, 'setup'), /@source "\.\.\/node_modules\/@ispa-tech\/element-vue\/dist"/)
})

test('show is much smaller than the detail file and the contract', () => {
  const size = (path) => readFileSync(join(current, path)).length
  const shown = ok(vue, 'show', 'modal').length
  assert.ok(shown < size('registry/vue/modal.json') / 2, String(shown))
  assert.ok(shown < size('components/modal.md') / 3, String(shown))
})

// --- The final data of the registry ---

test('contract events that are not established are shown apart and checked as unknown', () => {
  assert.match(ok(react, 'show', 'select'), /^NOT ESTABLISHED for react .*: select focus$/m)
  const root = project({ adapters: { vue: version }, blade: version })
  put(root, 'a.blade.php', '<x-ispa::button x-on:click="go()" />\n')
  assert.match(ok(root, 'check', 'a.blade.php'), / UNKNOWN <x-ispa::button> "x-on:click": the registry does not establish this event/)
})

test('a native handler is never listed as a component event, and check does not call it wrong', () => {
  const out = ok(react, 'show', 'select')
  assert.match(out, /^native handlers .*NOT component events.*: onFocus onSelect$/m)
  assert.ok(!/^events.*onSelect/m.test(out), out)
  const root = project({ adapters: { react: version, svelte: version } })
  put(root, 'a.tsx', "import { ISelect } from '@ispa-tech/element-react'\nexport const A = () => <ISelect onSelect={pick} />\n")
  assert.match(ok(root, 'check', 'a.tsx'), / UNKNOWN <ISelect> "onSelect" is a native handler of the framework/)
  // The mapping names the press of a Svelte button as the native `onclick`: that one is right.
  put(root, 'B.svelte', "<script>import { IButton } from '@ispa-tech/element-svelte'</script>\n<IButton onclick={go} />\n")
  assert.match(ok(root, 'check', 'B.svelte'), /0 errors, 0 warnings, 0 unknown/)
})

test('the programmatic API is printed, and its names are found through lookup.json', () => {
  const out = ok(vue, 'show', 'useToast')
  assert.match(out, /^useToast: function of toast in vue react$/m)
  assert.match(out, /^  useToast: \(\) => MessageApi$/m)
  assert.match(ok(vue, 'show', 'confirm'), /^  confirm: \(config: ConfirmConfig\) => ConfirmHandle$/m)
})

test('map answers from the mapping of the registry and never from a similar name', () => {
  assert.match(ok(vue, 'map', 'modal', 'modelValue', '--from', 'vue', '--to', 'react'), /^modelValue \[Open or closed\] -> open \(prop\), different/m)
  assert.match(ok(vue, 'map', 'select', 'onChange', '--from', 'react', '--to', 'blade'), /-> change \(event\), different/)
  assert.match(ok(vue, 'map', 'modal', 'modelVal', '--from', 'vue', '--to', 'react'), /^unknown: the mapping of vue has no row for "modelVal"/m)
  assert.match(ok(vue, 'map', 'divider', 'dashed', '--from', 'vue', '--to', 'react'), /^unknown: the registry has no mapping of divider/m)
  assert.match(ok(vue, 'map', 'modal', '--from', 'react', '--to', 'vue'), /onOk \[OK was pressed\] -> ok/)
  assert.equal(lookup(vue, 'map', 'modal', '--from', 'react').code, 2)
  const old = project({ adapters: { vue: publishedVersion }, contracts: published })
  assert.match(ok(old, 'map', 'modal', 'title', '--from', 'vue', '--to', 'react'), /^unknown: the registry has no mapping/m)
})

test('examples are named by kind, and repository files are never given as files of the package', () => {
  const out = ok(vue, 'show', 'button')
  assert.match(out, /^more: --example \(tested example; \d+ documentation snippets, not run by a test; \d+ pages in the repository only, not in the package\)$/m)
  const full = ok(vue, 'show', 'button', '--example')
  assert.match(full, /^browser-gate pages \(repository only, NOT files of the installed package\), under https:\/\/github\.com\//m)
  assert.match(full, /^documentation snippet \(no test runs it; may be incomplete\): README\.md of @ispa-tech\/element-vue$/m)
  assert.match(full, /^tested example, .* in the repository, not in the package:$/m)
})

test('a slot that a parent renders for its child is a slot of the child, an invented one is an error', () => {
  put(vue, 'S.vue', '<template>\n<ITabPanel><template #tab>A</template></ITabPanel>\n<ITabPanel><template #heading>A</template></ITabPanel>\n</template>\n')
  const { out } = lookup(vue, 'check', 'S.vue')
  // The tab panel's `tab` slot is drawn by the tabs around it, and the registry lists it.
  assert.doesNotMatch(out, /S\.vue:2 /)
  assert.match(out, /S\.vue:3 ERROR <ITabPanel> lists no slot "heading"/)
})

// --- The published registry of 2026.12.21 (index.json only) ---

test('2026.12.21: adapters and list fall back to index.json', () => {
  const root = project({ adapters: { vue: publishedVersion }, contracts: published })
  assert.match(ok(root, 'adapters'), /registry: 9 components \(index\.json\)/)
  const out = ok(root, 'list')
  assert.match(out, /^form \[available\] /m)
  assert.match(out, /2 more components|more components have only a contract/)
  assert.match(ok(root, 'list', '--grep', 'drawer'), /contract only .*drawer/)
})

test('2026.12.21: show, a missing component and a component without an entry', () => {
  const root = project({ adapters: { vue: publishedVersion }, contracts: published })
  assert.match(ok(root, 'show', 'form'), /^  layout$[\s\S]*no types in this registry: `types form` is exact/m)
  assert.match(ok(root, 'show', 'form', '--contract'), /layout: horizontal \| vertical \| inline/)
  assert.match(ok(project({ adapters: { react: publishedVersion }, contracts: published }), 'show', 'form'), /MISSING: react does not have form/)
  assert.match(ok(root, 'show', 'drawer'), /no registry entry for vue .*unknown/)
  assert.match(ok(root, 'contract', 'drawer'), /placement: \{ type: string/)
  assert.ok(!ok(root, 'contract', 'drawer').includes('motion:'))
  assert.match(ok(root, 'setup'), /no setup steps; see references\/setup\.md/)
})

// --- A project without the contracts ---

test('without contracts: they are named as an optional development dependency at the exact version', () => {
  const root = project({ adapters: { react: version }, contracts: null })
  const out = ok(root, 'adapters')
  assert.match(out, /optional and only read during development; never add it to the runtime dependencies/)
  assert.ok(out.includes(`npm install --save-dev @ispa-tech/element-contracts@${version}`))
  assert.ok(!/@latest|element-contracts(?!@)\s*$/m.test(out))
})

test('without contracts: show and list fall back to the installed adapter', () => {
  const root = project({ adapters: { react: version }, contracts: null })
  const shown = ok(root, 'show', 'modal')
  assert.match(shown, /Fallback: the declarations of the installed package/)
  assert.match(shown, /onOk\?: \(\) => void \| Promise<unknown>/)
  assert.match(ok(root, 'list'), /^react: modal$/m)
  const contract = lookup(root, 'contract', 'modal')
  assert.equal(contract.code, 2)
  assert.match(contract.err, /optional/)
})

// --- Contracts of another number than the adapter ---

test('version mismatch: show warns and prints the installed declarations, not the other registry', () => {
  const root = project({ adapters: { react: '2026.11.1' } })
  const out = ok(root, 'show', 'modal')
  assert.match(out, new RegExp(`WARNING: react 2026\\.11\\.1 is installed but the contracts are ${version.replaceAll('.', '\\.')}`))
  assert.ok(out.includes('@ispa-tech/element-contracts@2026.11.1'))
  assert.match(out, /open: boolean;/)
  assert.ok(!out.includes('NO react NAME') && !out.includes('maskClosable'), out)
})

test('version mismatch: check does not call anything of the other registry an error', () => {
  const root = project({ adapters: { vue: '2026.11.1' } })
  put(root, 'A.vue', '<template><IModal loading-text="a" /></template>\n')
  const out = ok(root, 'check', 'A.vue')
  assert.match(out, /WARNING: vue 2026\.11\.1/)
  assert.match(out, / WARN <IModal> has no prop "loading-text"/)
})

test('version mismatch on Blade: the installed view is the evidence', () => {
  const root = project({ blade: '2026.11.1' })
  assert.match(ok(root, 'show', 'modal'), /Shown instead: the declarations of the installed blade package[\s\S]*'okForm'/)
  put(root, 'a.blade.php', '<x-ispa::modal id="a" ok-fom="f" />\n')
  const { code, out } = lookup(root, 'check', 'a.blade.php')
  assert.equal(code, 0)
  assert.match(out, / UNKNOWN <x-ispa::modal> has no prop "ok-fom"/)
})

// --- Other commands ---

test('adapters reads the Blade number from composer.lock', () => {
  assert.ok(ok(project({ blade: version }), 'adapters').includes(`ispa-tech/element-blade ${version}`))
})

test('types reads the Blade view of any component', () => {
  assert.match(ok(project({ blade: version }), 'types', 'drawer'), /@props\(\[[\s\S]*'placement'/)
})

test('a wrong command, component or file ends with code 2', () => {
  assert.equal(lookup(vue, 'nothing').code, 2)
  assert.equal(lookup(vue, 'check', 'none.vue').code, 2)
  assert.equal(lookup(vue, 'show', 'button', '--adapter', 'angular').code, 2)
  const unknown = lookup(vue, 'show', 'no-such-thing')
  assert.equal(unknown.code, 2)
  assert.match(unknown.err, /no component/)
})

// --- Against real packages: those this repository has built, or those of a release when ISPA_TEST_NODE_MODULES names its node_modules ---

test('built packages: declarations and exports', (t) => {
  let released = process.env.ISPA_TEST_NODE_MODULES && resolve(process.env.ISPA_TEST_NODE_MODULES)
  if (!released) {
    const unbuilt = ['vue', 'react'].filter((adapter) => !existsSync(join(repo, 'packages', adapter, 'dist/index.d.ts')))
    // CI builds before this step, so there a skip would hide the only run against real declarations.
    if (unbuilt.length && process.env.CI) assert.fail(`packages/${unbuilt.join(' and packages/')} not built (no dist/index.d.ts): run \`pnpm build\` before \`pnpm skills:test\``)
    if (unbuilt.length) return t.skip('the packages are not built (pnpm build), and ISPA_TEST_NODE_MODULES is not set')
    released = builtModules()
  }
  const root = resolve(released, '..')
  const contracts = join(released, '@ispa-tech/element-contracts')
  assert.ok(existsSync(contracts), `no @ispa-tech/element-contracts under ${released}`)
  assert.match(ok(root, 'show', 'modal', '--adapter', 'vue', '--contracts', contracts), /^modal \(vue\) available/m)
  assert.match(ok(root, 'types', 'modal', '--adapter', 'react'), /onOk\?: \(\) => void \| Promise<unknown>/)
  assert.match(ok(root, 'types', 'form-item', '--adapter', 'vue'), /validateStatus/)
})
