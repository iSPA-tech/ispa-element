// The registry against sources that its generator does not read, or reads another way: the tables of the READMEs, the text of the files,
// and names that a person looked up. `registry:check` compares the generator with itself, so a fault of the generator shows only here.
import { globSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { registryFiles } from '../src/registry-files.ts'
import { checksOf } from '../src/registry-states.ts'

const root = path.resolve(import.meta.dirname, '../../..')
const read = (file: string) => readFileSync(path.join(root, file), 'utf8')
const files = registryFiles()
const json = (name: string) => JSON.parse(files[`${name}.json`]!)
const details = Object.keys(files).filter((name) => name.includes('/')).map((name) => [name.replace('.json', ''), JSON.parse(files[name]!)] as const)
const present = details.filter(([, one]) => one.status !== 'missing')
const events = (name: string): string[] => json(name).api.events
/** Without comments; a `//` inside an address stays. */
const code = (file: string) => read(file).replace(/\/\*[\s\S]*?\*\/|\{\{--[\s\S]*?--\}\}|<!--[\s\S]*?-->|(?<=^|\s)\/\/.*$/gm, '')

describe('the DOM events of an entry', () => {
  it('are those of the table in the README of plain HTML', () => {
    const table = read('packages/html/README.md').split('\n## Events\n')[1]!.split('\n## ')[0]!
    const rows = [...table.matchAll(/^\| ((?:`ispa:[a-z-]+`(?:, )?)+) \| ([^|]+) \|/gm)]
    expect(rows.length).toBeGreaterThan(8)
    for (const [, names, from] of rows) {
      const tags = [...from!.matchAll(/<ispa-([a-z-]+)>/g)].map((one) => one[1]!)
      const components = tags.length ? tags : /alert, a tag or a badge/.test(from!) ? ['alert', 'tag', 'badge'] : /toggle button/i.test(from!) ? ['toggle-button'] : /date or time picker/i.test(from!) ? ['date-picker', 'range-picker', 'time-picker', 'time-range-picker'] : []
      expect(components, from).not.toEqual([])
      for (const component of components)
        for (const adapter of ['html', 'astro']) {
          if (json(`${adapter}/${component}`).status === 'missing') continue
          for (const [, name] of names!.matchAll(/`([^`]+)`/g)) expect(events(`${adapter}/${component}`), `${adapter}/${component}`).toContain(name)
        }
    }
  })

  it('come through a helper that is handed on, a constant and a shared frame too', () => {
    for (const adapter of ['html', 'astro']) for (const name of ['date-picker', 'range-picker', 'time-picker']) expect(events(`${adapter}/${name}`), `${adapter}/${name}`).toEqual(['change', 'input', 'ispa:text-error'])
    expect(events('blade/theme-switch')).toEqual(['change', 'ispa-theme'])
    expect(events('blade/dropdown')).toContain('open-change')
    expect(json('html/popconfirm').signatures.events['ispa:confirm']).toMatchObject({ calls: ["ask(this, 'ispa:confirm')"], via: [expect.stringContaining('wait')] })
  })

  it('are those a person found in the Blade views and the Alpine scripts', () => {
    const found: Record<string, string[]> = {
      popconfirm: ['cancel', 'confirm', 'open-change'],
      upload: ['change', 'ispa:reveal', 'reject', 'remove'],
      cascader: ['change', 'dropdownvisiblechange', 'search'],
      tree: ['check', 'expand', 'select'],
      calendar: ['calendar-month', 'calendar-select'],
      modal: ['ispa-after-close', 'ispa-cancel', 'ispa-ok'],
      drawer: ['ispa-after-close', 'ispa-close'],
      input: ['input', 'search'],
      select: ['change', 'search'],
      'auto-complete': ['change', 'search'],
      'date-picker': ['change', 'ok', 'open-change', 'text-error'],
      'editable-text': ['ispa-editable-text-cancel', 'ispa-editable-text-change', 'ispa-editable-text-save'],
      slider: ['after-change', 'change'],
      'save-status': ['ispa-save-status-retry'],
      'action-bar': [],
      tag: ['close'],
    }
    for (const [name, list] of Object.entries(found)) expect(events(`blade/${name}`), name).toEqual(list)
  })

  it('are not claimed where the header of a Blade view says that there are none', () => {
    const none = globSync('packages/blade/resources/views/components/*.blade.php', { cwd: root }).filter((file) => /\bevents none\b/.test(read(file)))
    expect(none.length).toBeGreaterThan(15)
    // The menu of two of them is the script of the menu component, whose events bubble through it; a code block tells the others of its
    // group, on the window. Their headers do not say so.
    const wrong = ['add-to-calendar', 'code-block', 'language-switch']
    expect(events('blade/language-switch')).toEqual(['menu-click', 'menu-select'])
    expect(events('blade/code-block')).toEqual(['ispa-code-block-group'])
    expect(events('blade/add-to-calendar')).toEqual(['menu-click', 'menu-select'])
    for (const file of none) if (!wrong.includes(path.basename(file, '.blade.php'))) expect(events(`blade/${path.basename(file, '.blade.php')}`), file).toEqual([])
  })

  // The simple reader: every quoted name beside a call that raises an event, in every script and view, is in an entry.
  it('leave out no name that a script raises', () => {
    const listed = (adapters: string[]) => new Set(present.filter(([name]) => adapters.includes(name.split('/')[0]!)).flatMap(([, one]) => one.api.events as string[]))
    for (const [folder, adapters] of [['packages/alpine/src/*.ts', ['blade']], ['packages/blade/resources/views/components/*.php', ['blade']], ['packages/html/src/*.ts', ['html', 'astro']]] as const) {
      const have = listed([...adapters])
      for (const file of globSync(folder, { cwd: root })) {
        const text = code(file).replaceAll("\\'", "'")
        const helpers = [...text.matchAll(/const (\w+) = \((?:name|event): string[^\n]*(?:new CustomEvent|new Event|\$dispatch)/g)].map((one) => one[1]!)
        const call = new RegExp(`(?:new (?:Custom)?Event(?:<[^>(]*>)?\\(|\\$dispatch\\(|\\bask\\(\\w+, ${helpers.map((one) => `|\\b${one}\\(`).join('')})\\s*'([^']+)'`, 'g')
        for (const [, name] of text.matchAll(call)) if (!have.has(name!) && !have.has(`ispa:${name}`)) expect.fail(`${file}: ${name} is in no entry`)
      }
    }
  })

  it('are marked as not read when a name is not known', () => {
    for (const [name, one] of present) if (one.api.notes.some((note: string) => /event name/.test(note))) expect(one.signatures.not_read, name).toContain('events')
  })
})

describe('the callbacks of an entry', () => {
  it('are named by the source of the package, not by the framework alone', () => {
    for (const [name, one] of present) {
      const [adapter] = name.split('/')
      if (adapter !== 'react' && adapter !== 'svelte') continue
      const own = one.api.sources.concat(globSync(`packages/${adapter}/src/**/*.{ts,tsx}`, { cwd: root })).map(code).join('\n')
      for (const event of one.api.events) expect(new RegExp(`\\b${event}\\b`).test(own), `${name} ${event}`).toBe(true)
    }
  })

  it('leave out the native handlers that only share a name with a contract event', () => {
    for (const [name, handler, event] of [['react/select', 'onSelect', 'select'], ['svelte/select', 'onselect', 'select'], ['react/switch', 'onToggle', 'toggle'], ['svelte/switch', 'ontoggle', 'toggle'], ['svelte/alert', 'onclose', 'close']] as const) {
      const { api, signatures } = json(name)
      expect(api.events, name).not.toContain(handler)
      expect(signatures.events?.[handler], name).toBeUndefined()
      expect(api.native_handlers, name).toContain(handler)
      expect(api.unknown.events, name).toContain(event)
    }
    expect(events('svelte/alert')).toContain('ondismiss')
  })
})

describe('the events of the contract', () => {
  it('are each found, missing or unknown, in every adapter', () => {
    const bare = (name: string, component: string) => name.replace(/^ispa[:-]/, '').replace(new RegExp(`^${component}-`), '').replace(/-/g, '').toLowerCase()
    for (const [file, one] of present) {
      const component = file.split('/')[1]!
      const own = new Set<string>(one.api.events.map((name: string) => (one.api.event_model === 'callback' ? name.slice(2).toLowerCase() : bare(name, component))))
      for (const event of one.contract.events as string[]) {
        const places = [own.has(bare(event, component)), one.api.missing.events.includes(event), (one.api.unknown?.events ?? []).includes(event)].filter(Boolean)
        expect(places.length, `${file} ${event}`).toBe(1)
      }
    }
    expect(json('blade/table').api.missing.events).toEqual(expect.arrayContaining(['expand', 'expandedRowsChange']))
  })
})

describe('plain HTML', () => {
  it('gives the pickers their own tag, with its attributes and the script', () => {
    for (const name of ['date-picker', 'range-picker', 'time-picker', 'time-range-picker']) {
      const one = json(`html/${name}`)
      expect(one, name).toMatchObject({ import: "import '@ispa-tech/element-html'", source: { tag: 'ispa-picker', class: `ispa-${name}` } })
      expect(one.use, name).toBe(`<ispa-picker class="ispa-${name}">`)
      expect(one.api.props, name).toEqual(expect.arrayContaining(['allow-overnight', 'auto-swap', 'clearable', 'format', 'locale', 'picker', 'week-start']))
      expect(one.signatures.exposed, name).toHaveProperty('disabledDate')
    }
  })

  it('says which components without a tag need the script, and what it does there', () => {
    for (const name of ['toggle-button', 'alert', 'tag', 'badge', 'input', 'input-number', 'textarea', 'avatar', 'button']) {
      const one = json(`html/${name}`)
      expect(one.import, name).toBe("import '@ispa-tech/element-html'")
      expect(one.script.length, name).toBeGreaterThan(0)
      for (const part of one.script) expect(read(part.source).replace(/\s*\n\s*\*?\s*/g, ' '), name).toContain(part.does)
    }
    for (const name of ['card', 'steps', 'divider']) expect(json(`html/${name}`), name).toMatchObject({ import: null })
    // The classes that the listeners of the document look for, read without the generator.
    const known = new Set([...code('packages/html/src/clicks.ts').matchAll(/\.ispa-([a-z]+(?:-[a-z]+)*)/g)].map((one) => one[1]!))
    for (const name of known) if (files[`html/${name}.json`]) expect(json(`html/${name}`).import, name).not.toBeNull()
  })

  it('has every attribute of the README table', () => {
    const table = read('packages/html/README.md').split('\n## Tags\n')[1]!.split('\n## Events\n')[0]!
    for (const [name, wanted] of Object.entries({ popconfirm: ['question', 'description', 'ok-text', 'cancel-text', 'danger', 'placement', 'disabled'], select: ['searchable', 'clearable', 'placeholder', 'empty-text', 'clear-label', 'remove-label'], tooltip: ['text', 'placement', 'delay'] }))
      for (const attribute of wanted) {
        expect(table).toContain(`\`${attribute}\``)
        expect(json(`html/${name}`).api.props, name).toContain(attribute)
      }
  })

  it('names the stylesheet of every recipe', () => {
    for (const [file, one] of details.filter(([name]) => name.startsWith('html/'))) {
      if (one.status === 'missing') continue
      const name = file.split('/')[1]!
      const recipe = globSync('packages/core/src/recipes/*.ts', { cwd: root }).some((file) => new RegExp(`\\bblock: ['"]ispa-${name}['"]`).test(read(file)))
      expect(one.styles, name).toBe(recipe ? `@ispa-tech/element-css/${name}.css` : null)
    }
    for (const name of ['checkbox-group', 'radio-group', 'timeline-item']) expect(json(`html/${name}`).styles, name).not.toBeNull()
  })
})

describe('what a package exports beside its components', () => {
  // Not of one component: the plugin, the settings, the texts.
  const GENERAL: Record<string, string[]> = {
    vue: ['IspaElement', 'default', 'ISPA_ELEMENT_CONFIG', 'useIspaConfig', 'textsOf', 'useFormField', 'FORM', 'FORM_ITEM', 'CONTROL_HEIGHT_PX', 'IspaElementResolver', 'applyTheme', 'readTheme', 'routeLinks'],
    react: ['IspaProvider', 'useIspaConfig', 'applyTheme', 'readTheme', 'useIspaForm', 'routeLinks'],
    svelte: ['getTexts', 'setTexts'],
    astro: [],
  }

  it('is in the entry of the component that it belongs to', () => {
    const raised = (name: string) => json(`vue/${name}`).exports.map((one: { name: string }) => one.name)
    expect(raised('toast')).toEqual(expect.arrayContaining(['IToast', 'message', 'useToast']))
    expect(raised('confirm')).toEqual(expect.arrayContaining(['confirm', 'Modal']))
    expect(raised('notification')).toContain('notification')
    expect(raised('form')).toContain('useForm')
    expect(json('vue/toast').signatures).toMatchObject({ functions: { message: { type: 'MessageApi' } }, types: { MessageApi: expect.stringContaining('success: MessageMethod') } })
    expect(json('vue/confirm').signatures.functions.confirm.type).toContain('=>')
    expect(json('blade/toast').signatures.functions).toHaveProperty('$ispaToast')
  })

  it('leaves out no export of a package', () => {
    for (const [adapter, general] of Object.entries(GENERAL)) {
      const index = code(`packages/${adapter}/src/index.ts`) + (adapter === 'vue' ? code('packages/vue/src/components/index.ts') : '')
      const names = [...index.matchAll(/export \{([^}]*)\}/g)].flatMap(([, list]) => list!.split(',').map((one) => one.trim()).filter((one) => one && !one.startsWith('type ')).map((one) => one.split(/\s+as\s+/).at(-1)!))
      expect(names.length, adapter).toBeGreaterThan(20)
      const have = new Set(present.filter(([name]) => name.startsWith(`${adapter}/`)).flatMap(([, one]) => [one.source.export, ...(one.exports ?? []).map((item: { name: string }) => item.name)]))
      expect(names.filter((name) => !have.has(name) && !general.includes(name)), adapter).toEqual([])
    }
  })
})

describe('what a render function hands to a slot', () => {
  it('is read from the calls on the component\'s own slots', () => {
    const slots = (name: string) => json(`vue/${name}`).signatures.slots
    expect(slots('table')).toMatchObject({
      bodyCell: { props: ['column', 'record', 'index', 'text', 'value'] },
      headerCell: { props: ['column', 'title', 'index'] },
      expandedRowRender: { props: ['record', 'index', 'indent', 'expanded'] },
    })
    expect(slots('select').option).toEqual({ props: ['value', 'label'], spread: ['p.entry.raw'] })
    // `:in-month` on a `<slot>` arrives as `inMonth`.
    expect(slots('calendar').day.props).toEqual(['date', 'events', 'inMonth', 'isToday'])
    // The slots of a panel are not those of the tabs.
    for (const name of ['tabs', 'collapse', 'descriptions', 'select']) expect(slots(name).default, name).toEqual({})
    expect(slots('tree').title.props).toEqual(expect.arrayContaining(['key', 'title', 'dataRef']))
    for (const name of ['table', 'select', 'tabs', 'collapse', 'descriptions', 'tree', 'popconfirm']) expect(json(`vue/${name}`).signatures.not_read, name).toEqual([])
  })

  it('leaves out what cannot be read, and an event whose listener is called by hand has its type', () => {
    expect(json('vue/code-block').signatures.not_read).toEqual(['slots'])
    expect(json('blade/toast').signatures.not_read).toContain('events')
    expect(json('vue/popconfirm').signatures.events.confirm).toEqual({ type: '(e: MouseEvent) => unknown' })
  })
})

describe('the states of an entry', () => {
  const GROUPS = ['props', 'events', 'slots', 'methods', 'models', 'import', 'comparison', 'mapping', 'example']

  it('speak for every group, and for the component alone where there is none', () => {
    for (const [name, one] of details) expect(Object.keys(one.states), name).toEqual(one.status === 'missing' ? ['component'] : GROUPS)
    expect(json('react/form').states.component).toMatchObject({ state: 'unsupported' })
  })

  it('say "verified" only for what the independent check stored, and only while the facts are the same', () => {
    const { entries, checks } = JSON.parse(read('packages/contracts/registry-verified.json'))
    let checked = 0
    for (const [name, one] of present)
      for (const group of GROUPS) {
        if (one.states[group].state !== 'verified' || group === 'example') continue
        expect(entries[name]?.[group] ?? checks[name]?.[group], `${name} ${group}`).toMatch(new RegExp(`^${one.states[group].by}:`))
        checked++
      }
    expect(checked).toBeGreaterThan(900)
    for (const [name, one] of present) if (one.states.example.state === 'verified') expect(one.example, name).not.toBeNull()
  })

  it('have the facts behind the names that the independent check compared, and name what it could not compare', () => {
    const PART: Record<string, string> = { prop_types: 'props', required: 'props', defaults: 'props', event_signatures: 'events', slot_signatures: 'slots', exposed: 'exposed', importable: 'importable' }
    let left = 0
    for (const [name, one] of present)
      for (const [check, given] of Object.entries<{ by: string; left?: string[] }>(one.checks ?? {})) {
        for (const open of given.left ?? []) expect(Object.keys(one.signatures[PART[check]!]), `${name} ${check}`).toContain(open)
        left += given.left?.length ?? 0
      }
    expect(left).toBeGreaterThan(50)
    // A type with a parameter means something only where it is declared.
    expect(json('react/select').checks.prop_types).toEqual({ by: 'types', left: ['defaultValue', 'filterOption', 'options', 'value'] })
    expect(json('vue/pagination').checks.defaults).toEqual({ by: 'runtime' })
    // The packed code of an Astro component is compiled, and its defaults are read there; nothing renders it.
    expect(json('astro/popover').checks).toMatchObject({ props: { by: 'types' }, prop_types: { by: 'types' }, defaults: { by: 'code' } })
    // What an event carries was caught as it was sent. The name of an event can have a colon of its own.
    expect(json('html/toggle-button').states.events.state).toBe('verified')
    expect(json('html/table').checks.event_signatures).toEqual({ by: 'sent' })
    expect(json('html/editable-text').checks.event_signatures).toEqual({ by: 'sent', left: ['ispa:save'] })
  })

  it('lose a check when one of its facts changes', () => {
    const { api, signatures, styles = null } = json('vue/pagination')
    const checks = (signature: typeof signatures) => Object.keys(checksOf('vue', 'pagination', { api, signature, styles }))
    expect(checks(signatures)).toContain('defaults')
    const changed = structuredClone(signatures)
    changed.props.pageSize.default = '20'
    expect(checks(changed)).not.toContain('defaults')
    expect(checks(changed)).toContain('required')
  })

  it('never let a gap look complete', () => {
    for (const [name, one] of present) {
      const { not_read: unread } = one.signatures
      for (const [group, kind] of [['props', 'props'], ['events', 'events'], ['slots', 'slots']] as const)
        if (unread.some((part: string) => part === kind || (part.startsWith(`${kind}.`) && part !== 'props.type'))) expect(one.states[group].state, `${name} ${group}`).toBe('partial')
      if (unread.includes('exposed')) expect(one.states.methods.state, name).toBe('unknown')
      // Nothing listed and nothing checked: the reader is told.
      if (!one.api.events.length && one.api.unknown?.events.length) expect(one.states.events.reason, name).toBeTruthy()
    }
  })

  it('leave no doubt whose names a block has', () => {
    for (const [name, one] of present) expect([one.api.names_of, one.contract.names_of], name).toEqual([name.split('/')[0], 'contract (as in Vue)'])
  })
})

describe('the props, slots and members', () => {
  it('have the defaults that React takes out of `props` in the body', () => {
    const props = json('react/select').signatures.props
    expect([props.options.default, props.multiple.default, props.showSearch.default]).toEqual(['[]', 'false', 'false'])
    const rating = json('react/rating-summary').signatures.props
    expect([rating.average.default, rating.count.default, rating.max.default, rating.locale.default]).toEqual(['0', '0', '5', "'en-US'"])
  })

  it('have the value that the body falls back to, apart from the default', () => {
    const { size } = json('react/table').signatures.props
    expect(size.default).toBeUndefined()
    expect(size.fallback).toEqual(["'large'"])
    expect(json('react/pagination').signatures.props.showSizeChanger.fallback).toEqual(['total > 50'])
  })

  it('do not claim a slot whose name is made at run time', () => {
    const one = json('vue/code-block')
    expect(one.api.slots).not.toContain('default')
    expect(one.signatures.not_read).toContain('slots')
  })

  it('give what a template ref of Vue gives, which is unwrapped', () => {
    for (const [name, one] of present) for (const [member, type] of Object.entries(one.signatures.exposed ?? {})) if (name.startsWith('vue/')) expect(type, `${name} ${member}`).not.toMatch(/^(Shallow|Computed|WritableComputed)?Ref</)
    expect(json('vue/date-picker').signatures.exposed.input).toBe('HTMLInputElement | null')
  })

  it('put a function in brackets inside a union', () => {
    expect(json('react/select').signatures.events.onChange.type).toMatch(/^\(\(value: .*\) => void\) \| \(\(value: .*\) => void\)$/)
  })

  it('carry the usage comment of a Blade view', () => {
    expect(json('blade/modal').signatures.doc).toContain('ispa-dialog-open')
    expect(json('blade/date-picker').signatures.doc).toContain('disabled-dates')
    for (const [name, one] of present) if (name.startsWith('blade/')) expect(read(one.source.file).replace(/\s+/g, ' '), name).toContain((one.signatures.doc ?? '').slice(0, 200))
  })
})

describe('the slots of an entry', () => {
  const missing = (one: { api: { missing: { slots: string[] } } }) => one.api.missing.slots
  const camel = (name: string) => name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase())
  /** What the comment of a component calls its slots, on any number of lines and without what it puts in brackets. */
  const stated = (file: string) => {
    let text = read(file).match(/How to use it:([\s\S]*?)(?:--\}\}|-->)/)?.[1] ?? ''
    while (/\([^()]*\)/.test(text)) text = text.replace(/\([^()]*\)/g, '')
    const clause = text.match(/(?:^|[.;])\s*slots?\s+([^.;]*)/)?.[1] ?? ''
    return clause.replace(/\band so on\b/, '').split(/,|\band\b/).flatMap((part) => part.trim().match(/^(?!none\b)[a-zA-Z][\w-]*/)?.[0] ?? []).map(camel)
  }

  it('have the slots of a Vue child that its parent draws', () => {
    for (const [name, slots, parent] of [['tab-panel', ['default', 'tab'], 'tabs'], ['collapse-panel', ['default', 'extra', 'header'], 'collapse'], ['descriptions-item', ['default', 'label'], 'descriptions']] as const) {
      const one = json(`vue/${name}`)
      expect(one.api.slots, name).toEqual(slots)
      expect(missing(one), name).toEqual([])
      expect(one.api.sources, name).toContain(`packages/vue/src/components/i-${parent}.vue`)
      expect(Object.keys(one.signatures.slots), name).toEqual(slots)
      // The types of the package do not have them, so nothing but the source shows them.
      expect(one.states.slots.state, name).toBe('extracted')
    }
  })

  it('have the named slots of a Blade view, also where its comment runs over a line', () => {
    expect(json('blade/popover').api.slots).toEqual(['content', 'default', 'title'])
    expect(json('blade/popconfirm').api.slots).toEqual(['default', 'description', 'title'])
    expect(json('blade/tree').api.slots).toEqual(['empty'])
    for (const name of ['popover', 'popconfirm']) expect(missing(json(`blade/${name}`)), name).toEqual([])
    expect(missing(json('blade/tree'))).toEqual(['title'])
  })

  it('have a slot of Astro that is only rendered from the script', () => {
    expect(json('astro/spin').api.slots).toEqual(['default', 'indicator', 'tip'])
    expect(missing(json('astro/spin'))).toEqual([])
  })

  it('are all those that the comment of a Vue component or a Blade view names', () => {
    let seen = 0
    for (const [name, one] of present) {
      if (!/^(vue|blade)\//.test(name)) continue
      const names = stated(one.source.file)
      seen += names.length
      expect(one.api.slots.map(camel), name).toEqual(expect.arrayContaining(names))
    }
    expect(seen).toBeGreaterThan(150)
  })

  it('are unknown, not missing, where the source leaves it open', () => {
    // The view prints `$emptyText`, a prop: a slot of that name would fill it, and nothing says that it may.
    expect(json('blade/table').api.unknown.slots).toEqual(['emptyText'])
    expect(missing(json('blade/table'))).not.toContain('emptyText')
    // The page chooses these names with the keys of its items.
    for (const name of ['collapse', 'descriptions', 'stat-strip', 'tabs']) expect(json(`astro/${name}`).api.unknown.slots, name).toEqual(['default'])
    expect(json('astro/tree').api.unknown.slots).toEqual(['title'])
    for (const name of ['astro/steps', 'blade/code-block']) expect(json(name).states.slots, name).toMatchObject({ state: 'partial' })
    for (const [name, one] of present) {
      const open: string[] = one.api.unknown?.slots ?? []
      if (open.length) expect(one.states.slots, name).toMatchObject({ state: 'partial', reason: expect.stringContaining(open[0]!) })
      for (const slot of open) expect([...one.api.slots, ...missing(one)], name).not.toContain(slot)
    }
  })

  it('stay missing where the comment says so or gives another name', () => {
    expect(missing(json('blade/select'))).toEqual(['option', 'tagRender', 'notFoundContent'])
    expect(missing(json('blade/app-download'))).toEqual(['ios', 'android'])
    expect(missing(json('blade/table'))).toEqual(['bodyCell', 'headerCell', 'expandedRowRender'])
  })
})

// Findings F17 to F19 of the review of 2026-12-29, and the licence line of the pricing toggle.
describe('the words that an entry takes from a text', () => {
  const notes = (name: string): string[] => json(name).contract.adapter_notes

  it('leave out a paragraph that names the package only to compare another one with it', () => {
    expect(notes('vue/switch')).toEqual([])
    expect(notes('blade/switch')).toHaveLength(1)
    expect(notes('vue/count').join(' ')).not.toContain('differs from the Vue component')
    expect(notes('vue/calendar').join(' ')).not.toContain('shared with Vue')
    // A paragraph that says something about both stays with both.
    for (const name of ['vue/compare-slider', 'blade/compare-slider']) expect(notes(name).join(' '), name).toContain('Without it Vue warns in development and Blade throws')
    for (const name of ['react/button', 'svelte/button', 'astro/button']) expect(notes(name).join(' '), name).toContain('as `default` in React, Svelte and Astro')
  })

  it('have the usage of a Blade view, not the licence line that stands before it', () => {
    const { doc } = json('blade/pricing-toggle').signatures
    expect(doc).not.toContain('MIT License')
    expect(doc).toContain('How to use it: props plans, plan, cycle')
    for (const [name, one] of present) if (name.startsWith('blade/') && read(one.source.file).includes('How to use it:')) expect(one.signatures.doc, name).toContain('How to use it:')
  })
})

describe('a native attribute with the name of a contract prop', () => {
  it('is not the prop when it takes another kind of value', () => {
    for (const adapter of ['react', 'svelte', 'astro']) {
      const { api, contract } = json(`${adapter}/skeleton`)
      expect(contract.props.title.type).toBe('boolean')
      expect(api.inherited, adapter).not.toContain('title')
      expect(api.native_props, adapter).toEqual(['title'])
      expect(api.missing.props, adapter).toContain('title')
      expect(json(`${adapter}/skeleton`).signatures.renamed?.title, adapter).toBeUndefined()
      // The title of a button is the tooltip in the contract too.
      expect(json(`${adapter}/button`).api, adapter).toMatchObject({ inherited: ['title'] })
      expect(json(`${adapter}/button`).api.native_props, adapter).toBeUndefined()
    }
    expect(json('svelte/slider').api.inherited).toEqual(['disabled', 'max', 'min', 'step'])
  })
})

describe('the types that the signatures name', () => {
  it('say each whether the package exports it', () => {
    let yes = 0
    for (const [name, one] of present) {
      const [adapter] = name.split('/')
      const { types = {}, importable = {} } = one.signatures
      expect(Object.keys(importable), name).toEqual(Object.keys(types).map((title) => title.replace(/<.*/, '')))
      // The simple reader: `export { IBadge, type IBadgeProps }` and `export type { A, B }`. Plain HTML and Blade ship no types.
      const index = ['html', 'blade'].includes(adapter!) ? '' : code(`packages/${adapter}/src/index.ts`)
      const names = [...index.matchAll(/\btype (?:\w+ as )?(\w+)/g), ...[...index.matchAll(/export type \{([^}]*)\}/g)].flatMap(([, list]) => [...list!.matchAll(/(\w+)\s*(?:,|$)/g)])].map((one) => one[1])
      for (const [type, given] of Object.entries(importable)) expect(given, `${name} ${type}`).toBe(names.includes(type))
      yes += Object.values(importable).filter((given) => given === true).length
    }
    expect(yes).toBeGreaterThan(50)
    // A type inside `<script setup>` cannot be exported at all.
    expect(json('vue/pricing-toggle').signatures.importable).toEqual({ Cycle: false, Plan: false })
  })
})

describe('a default', () => {
  it('names no private constant', () => {
    expect(json('vue/descriptions').signatures.props.column.default).toBe('{ xxl: 3, xl: 3, lg: 3, md: 3, sm: 2, xs: 1 }')
    expect(json('astro/empty').signatures.props.icon.default).toMatch(/^'.*…'$/)
    for (const [name, one] of present)
      for (const [prop, { default: value }] of Object.entries<{ default?: string }>(one.signatures.props ?? {}))
        if (value) expect(value.replace(/'(?:\\.|[^'\\])*'/g, '').match(/(?<![.\w])[A-Z][A-Z_]{2,}\b/)?.[0] ?? 'INF', `${name} ${prop}`).toBe('INF')
  })
})
