// Compares the component registry with facts that its generator does not produce. Nothing here imports packages/contracts/src: the
// generator reads the sources of the adapters, and this reads the packed packages, their declarations, and the events that really ran.
//
//   collect(folder, events)    the evidence, from node_modules of `folder` and from the recorder of scripts/verify
//   verify(details, evidence)  { failures, verified }: what does not fit, and for each entry the groups that were compared and fit
import { existsSync, globSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import ts from 'typescript'

const root = path.resolve(import.meta.dirname, '../..')
const { JSDOM } = createRequire(path.join(root, 'packages/html/package.json'))('jsdom')
const pascal = (id) => id.split('-').map((part) => part[0].toUpperCase() + part.slice(1)).join('')
const lower = (name) => name[0].toLowerCase() + name.slice(1)
/** Exports of a package that belong to no single component. A new one is a decision: here, or in the entry of a component. */
const GENERAL = {
  vue: ['IspaElement', 'default', 'ISPA_ELEMENT_CONFIG', 'useIspaConfig', 'textsOf', 'useFormField', 'FORM', 'FORM_ITEM', 'CONTROL_HEIGHT_PX', 'IspaElementResolver', 'routeLinks'],
  react: ['IspaProvider', 'useIspaConfig', 'useIspaForm', 'routeLinks'],
  svelte: ['getTexts', 'setTexts'],
}
/** How each group was compared; the registry repeats these names in `states.*.by`. */
export const METHODS = {
  declarations: 'The names were compared both ways with the TypeScript declarations of the packed package.',
  events: 'Each event was seen while the tests of the package ran its scripts, and no other event was seen from them.',
  sent: 'The event was caught while the tests ran its script: whether it has a `detail`, the names in it and whether it can be prevented are those of the calls. The values and their types were not compared.',
  package: 'The import, the tag, the class and the stylesheet were looked up in the packed package and in the sample pages of the repository.',
}

/**
 * What the calls of an entry say about the event that they send: `{ detail, cancelable }` for each call. `detail` is `none`, the names in the
 * object, or null where the call alone does not tell; `more` is set where a spread adds names that are not written there.
 */
export function sentBy({ calls = [], via = [] }) {
  const read = (text) => {
    let call
    const visit = (node) => {
      if (!call && (ts.isNewExpression(node) || ts.isCallExpression(node))) call = node
      else node.forEachChild(visit)
    }
    visit(ts.createSourceFile('call.ts', `(${text})`, ts.ScriptTarget.ESNext, true))
    return call
  }
  const namesOf = (node) => {
    if (!node || !ts.isObjectLiteralExpression(node)) return { detail: null }
    const spread = node.properties.some((one) => ts.isSpreadAssignment(one))
    if (node.properties.some((one) => one.name && ts.isComputedPropertyName(one.name))) return { detail: null }
    return { detail: node.properties.flatMap((one) => (one.name ? [one.name.text] : [])).sort(), ...(spread && { more: true }) }
  }
  const made = (call) => {
    const callee = call?.expression.getText()
    if (/(^|\.)\$dispatch$/.test(callee ?? '')) return { ...(call.arguments[1] ? namesOf(call.arguments[1]) : { detail: [] }), cancelable: true }
    if (!call || !ts.isNewExpression(call) || !/^(?:Custom)?Event$/.test(callee)) return null
    const init = call.arguments?.[1]
    if (init && !ts.isObjectLiteralExpression(init)) return { detail: null, cancelable: null }
    if (init?.properties.some((one) => ts.isSpreadAssignment(one))) return { detail: null, cancelable: null }
    const part = (name) => init?.properties.find((one) => one.name?.getText() === name)
    const [detail, cancelable] = [part('detail'), part('cancelable')]
    const answer = cancelable && ts.isPropertyAssignment(cancelable) ? { true: true, false: false }[cancelable.initializer.getText()] ?? null : cancelable ? null : false
    return { ...(!detail ? { detail: 'none' } : ts.isPropertyAssignment(detail) ? namesOf(detail.initializer) : { detail: null }), cancelable: answer }
  }
  return calls.flatMap((text) => {
    const own = made(read(text))
    if (own) return [own]
    // A helper of the script sends it: what is written there counts, and what the helper is handed does not show in it.
    const helped = via.map((one) => made(read(one)))
    return helped.length && helped.every(Boolean) ? helped : [{ detail: null, cancelable: null }]
  })
}

/** Whether an event that was sent is one that a call describes; null in a call fits everything. */
export const fitsCall = ({ detail, cancelable }, said) =>
  (said.cancelable === null || said.cancelable === cancelable) &&
  (said.detail === null || (said.detail === 'none' ? detail === 'none' : Array.isArray(detail) && said.detail.every((name) => detail.includes(name)) && (said.more || detail.length === said.detail.length)))

/** The names that the types of the installed Vue, React and Svelte components have. */
function declarations(folder, components) {
  const modules = path.join(folder, 'node_modules')
  const probe = path.join(folder, 'registry-types.ts')
  const id = (adapter, name) => `${adapter}_${name.replaceAll('-', '_')}`
  const all = ['vue', 'react', 'svelte'].flatMap((adapter) => components[adapter].map((name) => ({ adapter, name, key: id(adapter, name) })))
  const code = [
    "import type { VNodeProps, AllowedComponentProps, ComponentCustomProps, ComponentPublicInstance } from 'vue'",
    "import type { ComponentProps as ReactProps } from 'react'",
    "import type { ComponentProps as SvelteProps } from 'svelte'",
    'export type Base = VNodeProps & AllowedComponentProps & ComponentCustomProps',
    'export type Instance = ComponentPublicInstance',
    ...['vue', 'react', 'svelte'].map((adapter) => `import * as ${adapter}All from '@ispa-tech/element-${adapter}'\nexport { ${adapter}All }`),
    ...all.map(({ adapter, name, key }) => `import { I${pascal(name)} as ${key} } from '@ispa-tech/element-${adapter}'\nexport type T_${key} = ${adapter === 'vue' ? `InstanceType<typeof ${key}>` : `${adapter === 'react' ? 'React' : 'Svelte'}Props<typeof ${key}>`}`),
  ].join('\n')
  const options = { module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, target: ts.ScriptTarget.ESNext, customConditions: ['svelte'], strict: true, skipLibCheck: true, noEmit: true, types: [] }
  const host = ts.createCompilerHost(options)
  const { getSourceFile, fileExists, readFile } = host
  host.fileExists = (file) => file === probe || fileExists(file)
  host.readFile = (file) => (file === probe ? code : readFile(file))
  host.getSourceFile = (file, ...rest) => (file === probe ? ts.createSourceFile(file, code, ts.ScriptTarget.ESNext, true) : getSourceFile(file, ...rest))
  const program = ts.createProgram([probe], options, host)
  const checker = program.getTypeChecker()
  const tree = program.getSourceFile(probe)
  const alias = new Map(tree.statements.filter(ts.isTypeAliasDeclaration).map((one) => [one.name.text, checker.getTypeAtLocation(one.name)]))
  const members = (type) => (type.isUnion() ? type.types : [type]).flatMap((part) => checker.getPropertiesOfType(part))
  const names = (type) => new Set(members(type).map((one) => one.name))
  /** The shipped file with the code of an export: several components can share one. */
  const fileOf = new Map(tree.statements.filter(ts.isImportDeclaration).flatMap((one) => (one.importClause?.namedBindings && ts.isNamedImports(one.importClause.namedBindings) ? [...one.importClause.namedBindings.elements] : [])).map((one) => {
    const symbol = checker.getSymbolAtLocation(one.name)
    const target = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol
    return [one.name.text, target.declarations?.[0].getSourceFile().fileName]
  }))
  const [base, instance] = [names(alias.get('Base')), names(alias.get('Instance'))]
  const out = {}
  for (const { adapter, name, key } of all) {
    const type = alias.get(`T_${key}`)
    if (!type || type.flags & (ts.TypeFlags.Any | ts.TypeFlags.Never)) throw new Error(`${adapter}/${name}: the types of the packed component were not read`)
    if (adapter === 'vue') {
      const given = Object.fromEntries(members(type).filter((one) => /^\$(props|slots)$/.test(one.name)).map((one) => [one.name, checker.getTypeOfSymbolAtLocation(one, tree)]))
      // A prop marked `@internal` is in the types and not part of the public API. The type of the defaults repeats it without the mark.
      const internal = new Set()
      const visit = (node) => {
        if (node.name && ts.getJSDocTags(node).some((tag) => tag.tagName.text === 'internal')) internal.add(node.name.getText())
        node.forEachChild(visit)
      }
      visit(program.getSourceFile(fileOf.get(key)))
      const props = [...names(given.$props)].filter((one) => !base.has(one) && !internal.has(one))
      const slotNames = [...names(given.$slots)]
      const own = new Set(props)
      out[`vue/${name}`] = {
        names: props.map((one) => (/^on[A-Z]/.test(one) ? lower(one.slice(2)) : one)),
        slots: slotNames,
        // `[x: \`panel-${number}\`]`: names made at run time. A component without slots has the general type of Vue, whose index takes any string.
        dynamicSlots: checker.getIndexInfosOfType(given.$slots).some((info) => !(info.keyType.flags & ts.TypeFlags.String)),
        members: [...names(type)].filter((one) => !one.startsWith('$') && !instance.has(one) && !own.has(one) && !internal.has(one)),
      }
    } else {
      const shipped = (one) => one.declarations?.some((node) => node.getSourceFile().fileName.includes(`element-${adapter}/`))
      const list = members(type)
      out[`${adapter}/${name}`] = {
        taken: takenIn(fileOf.get(key)),
        // Two components of one file share what `taken` found.
        alone: [...fileOf.values()].filter((file) => file === fileOf.get(key)).length === 1,
        own: [...new Set(list.filter(shipped).map((one) => one.name))], native: [...new Set(list.filter((one) => !shipped(one)).map((one) => one.name))],
      }
    }
  }
  const exportsOf = {}
  for (const adapter of ['vue', 'react', 'svelte']) {
    const file = program.getSourceFiles().find((one) => one.fileName.endsWith(`element-${adapter}/dist/index.d.ts`))
    exportsOf[adapter] = checker
      .getExportsOfModule(checker.getSymbolAtLocation(file))
      .filter((one) => (one.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(one) : one).flags & ts.SymbolFlags.Value)
      .map((one) => one.name)
  }
  return { types: out, exports: exportsOf, modules }
}

/** The names that the shipped code of a component takes out of an object, `{ onKeyDown: a, ...rest }`: its props are among them. */
function takenIn(declaration) {
  const file = declaration.replace(/\.svelte\.d\.ts$/, '.svelte').replace(/\.d\.ts$/, '.js')
  const text = readFileSync(file, 'utf8')
  const code = file.endsWith('.svelte') ? [...text.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map((one) => one[1]).join('\n') : text
  const names = new Set()
  const visit = (node) => {
    if (ts.isObjectBindingPattern(node)) for (const one of node.elements) if (!one.dotDotDotToken) names.add((one.propertyName ?? one.name).getText().replace(/^['"]|['"]$/g, ''))
    node.forEachChild(visit)
  }
  visit(ts.createSourceFile('code.ts', code, ts.ScriptTarget.ESNext, true))
  return names
}

/** What the sample pages of plain HTML show, read by a parser of HTML: the tag that has the class of a component, or stands around it. */
function samples() {
  const out = {}
  for (const file of globSync('packages/html/demo/*.html', { cwd: root }).sort()) {
    const { document } = new JSDOM(readFileSync(path.join(root, file), 'utf8')).window
    const page = path.basename(file, '.html')
    for (const el of document.querySelectorAll('[class*="ispa-"]'))
      for (const name of el.classList) {
        const block = name.match(/^ispa-([a-z]+(?:-[a-z]+)*)$/)?.[1]
        if (!block) continue
        const tag = el.localName.startsWith('ispa-') ? el.localName : null
        const around = page === block && el.parentElement?.localName.startsWith('ispa-') ? el.parentElement.localName : null
        ;(out[block] ??= []).push({ page, tag, around })
      }
  }
  return out
}

export function collect(folder, recorded, details) {
  const modules = path.join(folder, 'node_modules/@ispa-tech')
  const components = Object.fromEntries(['vue', 'react', 'svelte'].map((adapter) => [adapter, Object.keys(details).filter((name) => name.startsWith(`${adapter}/`) && details[name].status !== 'missing').map((name) => name.split('/')[1])]))
  const readme = readFileSync(path.join(root, 'packages/html/README.md'), 'utf8')
  return {
    ...declarations(folder, components),
    vueCode: globSync('dist/**/*.js', { cwd: path.join(modules, 'element-vue') }).map((file) => readFileSync(path.join(modules, 'element-vue', file), 'utf8')).join('\n'),
    script: readFileSync(path.join(modules, 'element-html/dist/element.js'), 'utf8'),
    sheets: new Set(globSync('dist/*.css', { cwd: path.join(modules, 'element-css') }).map((file) => path.basename(file, '.css'))),
    samples: samples(),
    toldSlots: toldSlots(details),
    readmeEvents: new Set([...readme.matchAll(/^\| ((?:`ispa:[a-z-]+`(?:, )?)+) \|/gm)].flatMap((row) => [...row[1].matchAll(/`([^`]+)`/g)].map((one) => one[1]))),
    recorded,
  }
}

/**
 * The slots that people were told about or that another component draws, found without the reader of the registry: the comment of a Vue
 * component, a Blade view or an Astro component, and `panel.slots.tab()` in the Vue component that draws its children. The types of a
 * package cannot show these: Vue makes them from the template of the child alone.
 */
function toldSlots(details) {
  const parents = globSync('packages/vue/src/components/*.vue', { cwd: root }).map((file) => readFileSync(path.join(root, file), 'utf8'))
  const out = {}
  for (const [where, one] of Object.entries(details)) {
    const [adapter, name] = where.split('/')
    if (one.status === 'missing' || !['vue', 'blade', 'astro'].includes(adapter)) continue
    const text = readFileSync(path.join(root, one.source.file), 'utf8')
    const told = new Set()
    if (adapter === 'astro') {
      for (const [, names] of text.matchAll(/\bslots? ((?:`[a-zA-Z-]+`(?:, | and )?)+)/g)) for (const [, slot] of names.matchAll(/`([^`]+)`/g)) told.add(slot)
    } else {
      // One character after the other, so that brackets inside brackets do not end the list.
      let [depth, plainText] = [0, '']
      for (const char of (text.split('How to use it:')[1] ?? '').split(/--\}\}|-->/)[0]) {
        if (char === '(') depth++
        if (!depth) plainText += char
        if (char === ')') depth--
      }
      const sentence = plainText.split(/[.;]/).map((part) => part.trim()).find((part) => /^slots?\s/.test(part)) ?? ''
      for (const slot of sentence.replace(/^slots?\s+|\s+and so on\b/g, '').split(/\s*,\s*|\s+and\s+/)) if (slot && !slot.startsWith('none')) told.add(slot.split(/\s/)[0])
    }
    if (adapter === 'vue') {
      const child = `I${name.split('-').map((part) => part[0].toUpperCase() + part.slice(1)).join('')}`
      for (const parent of parents) if (new RegExp(`type === ${child}\\b`).test(parent)) for (const [, slot] of parent.matchAll(/\b(?:panel|node)\.slots\.(\w+)/g)) told.add(slot)
    }
    out[where] = [...told]
  }
  return out
}

const list = (names) => [...names].sort().join(', ')

/** `details` is `{ '<adapter>/<component>': entry }`. `checks` says for which events the `detail` was compared too. */
export function verify(details, evidence) {
  const failures = []
  const verified = {}
  const present = Object.entries(details).filter(([, one]) => one.status !== 'missing')
  const check = (where, group, by, problems) => {
    if (problems.length) failures.push(...problems.map((one) => `${where} ${group}: ${one}`))
    else (verified[where] ??= {})[group] = by
  }
  const beside = (wanted, have, text) => {
    const lacking = [...new Set(wanted)].filter((one) => !have.has(one))
    return lacking.length ? [`${text} ${list(lacking)}`] : []
  }

  for (const [where, one] of present) {
    const [adapter, name] = where.split('/')
    const { api, signatures } = one
    const unread = new Set(signatures.not_read)
    const types = evidence.types[where]
    const spelled = (slot) => slot.replace(/-/g, '').toLowerCase()
    const have = new Set(api.slots.map(spelled))
    const told = (evidence.toldSlots[where] ?? []).filter((slot) => !have.has(spelled(slot)))
    // `<x-slot:panel-0>` and so on: names that the page counts, which the entry has to call not read.
    if (told.length && !(unread.has('slots') && told.every((slot) => slot.startsWith('`<x-slot:')))) failures.push(`${where} slots: the comment or the parent has ${list(told)}, the entry does not`)
    // What an entry calls missing must not be in the types either, under any spelling. The default slot of React and Svelte is `children`.
    const typed = new Set((adapter === 'vue' ? types.slots : types ? [...types.own, ...(types.alone && types.taken.has('children') ? ['children'] : [])] : []).map(spelled))
    const there = api.missing.slots.filter((slot) => typed.has(spelled(slot === 'default' && adapter !== 'vue' ? 'children' : slot)))
    if (there.length) failures.push(`${where} slots: called missing, and the types have ${list(there)}`)
    if (adapter === 'vue') {
      const names = new Set(types.names)
      // A prop and an event that share a letter case, such as `onOk`, both show as `ok`.
      check(where, 'props', 'declarations', beside(api.props, new Set([...names, ...types.names.map((event) => `on${event[0].toUpperCase()}${event.slice(1)}`)]), 'not in the types:'))
      check(where, 'events', 'declarations', [...beside(api.events, names, 'not in the types:'), ...beside(types.names, new Set([...api.props.map((prop) => (/^on[A-Z]/.test(prop) ? lower(prop.slice(2)) : prop)), ...api.events]), 'in the types, not in the entry:')])
      // A slot that only a render function draws has no type. It has to be in the packed code then, and the group is not called verified.
      const untyped = api.slots.filter((slot) => !types.slots.includes(slot))
      const drawn = untyped.filter((slot) => new RegExp(`\\.${slot}\\b`).test(evidence.vueCode))
      const slots = [...beside(untyped, new Set(types.dynamicSlots ? [] : drawn), 'not in the types:'), ...beside(types.slots, new Set(api.slots), 'in the types, not in the entry:')]
      if (types.dynamicSlots && !unread.has('slots')) slots.push('the types have slots whose names are made at run time, and the entry does not say so')
      if (slots.length || (!untyped.length && !types.dynamicSlots)) check(where, 'slots', 'declarations', slots)
      if (!unread.has('exposed')) check(where, 'methods', 'declarations', [...beside(Object.keys(signatures.exposed ?? {}), new Set(types.members), 'not in the types:'), ...beside(types.members, new Set(Object.keys(signatures.exposed ?? {})), 'in the types, not in the entry:')])
    }
    if (adapter === 'react' || adapter === 'svelte') {
      const isEvent = (prop) => (adapter === 'react' ? /^on[A-Z]/ : /^on[a-z]/).test(prop)
      const [own, native] = [new Set(types.own), new Set(types.native)]
      const slots = new Set(api.slots)
      const accepted = new Set([...own, ...native])
      // A name of the framework counts only when the shipped component takes it itself.
      const unnamed = (names) => names.filter((prop) => !own.has(prop) && native.has(prop) && !types.taken.has(prop))
      const said = (names) => (names.length ? [`only the framework has ${list(names)}, and the component does not take it`] : [])
      const props = api.props.filter((prop) => !slots.has(prop) && prop !== 'aria-label')
      check(where, 'props', 'declarations', [...beside(api.props, accepted, 'not in the types:'), ...said(unnamed(props)), ...beside(types.own.filter((prop) => !isEvent(prop)), new Set([...api.props, ...api.slots]), 'in the types, not in the entry:')])
      const events = [...beside(api.events, accepted, 'not in the types:'), ...said(unnamed(api.events)), ...beside(types.own.filter(isEvent), new Set(api.events), 'in the types, not in the entry:')]
      if (events.length || !(api.unknown?.events ?? []).length) check(where, 'events', 'declarations', events)
      check(where, 'slots', 'declarations', beside(api.slots, new Set([...own, ...(native.has('children') ? ['children'] : [])]), 'not in the types:'))
    }

    if (adapter === 'html') {
      const shown = evidence.samples[name] ?? []
      const tag = shown.find((sample) => sample.tag)?.tag ?? shown.find((sample) => sample.around)?.around ?? null
      const problems = []
      if (shown.length && one.source.tag !== tag && !(one.source.tag === `ispa-${name}`)) problems.push(`the samples have the tag ${tag}, the entry says ${one.source.tag}`)
      if (one.source.tag && !evidence.script.includes(one.source.tag)) problems.push(`the script does not define ${one.source.tag}`)
      if (one.source.tag && !one.use.startsWith(`<${one.source.tag}`)) problems.push(`\`use\` does not show ${one.source.tag}`)
      // A class that the packed script looks for on the page.
      const helped = new RegExp(`\\.ispa-${name}(?=__(?:dismiss|close|remove|clear|visibility|increase|decrease|control|image|count|input--grow)|\\[|:is)`).test(evidence.script)
      if ((one.source.tag || helped) && one.import === null) problems.push('the script answers this component, and the entry has no import')
      const sheet = `@ispa-tech/element-css/${name}.css`
      if (evidence.sheets.has(name) !== (one.styles === sheet)) problems.push(evidence.sheets.has(name) ? `${sheet} exists, the entry says ${one.styles}` : `${one.styles} is not in the package`)
      check(where, 'import', 'package', problems)
    }
  }

  // The DOM events, as the scripts sent them.
  const scripted = (one) => one.api.sources.filter((file) => file.endsWith('.ts'))
  const claims = (one, event) => one.api.events.includes(event)
  const htmlEntries = present.filter(([where]) => where.startsWith('html/'))
  const bladeEntries = present.filter(([where]) => where.startsWith('blade/'))
  const seenBy = new Map()
  const payloads = new Map()
  let sent
  const mark = (where, event) => {
    seenBy.set(where, (seenBy.get(where) ?? new Set()).add(event))
    payloads.set(where, [...(payloads.get(where) ?? []), sent])
  }
  for (const line of evidence.recorded) {
    const { event, scripts, classes } = line
    sent = line
    const shared = (one) => scripts.some((file) => scripted(one).includes(file))
    if (scripts.some((file) => file.startsWith('packages/html/'))) {
      const clicks = scripts.some((file) => file.endsWith('/clicks.ts'))
      const owners = htmlEntries.filter(([where, one]) => shared(one) && (!clicks || classes.includes(where.split('/')[1])))
      for (const [where, one] of owners) {
        if (claims(one, event)) mark(where, event)
        else failures.push(`${where} events: ${scripts.join(', ')} sent ${event}, which is not in the entry`)
        const twin = details[where.replace('html/', 'astro/')]
        if (!twin || twin.status === 'missing') continue
        if (claims(twin, event)) mark(where.replace('html/', 'astro/'), event)
        else failures.push(`${where.replace('html/', 'astro/')} events: ${scripts.join(', ')} sent ${event}, which is not in the entry`)
      }
    } else if (scripts.some((file) => file.startsWith('packages/alpine/'))) {
      const owners = bladeEntries.filter(([, one]) => shared(one))
      // A script that two components share, as the dialog, gives each event to one of them at least.
      const having = owners.filter(([, one]) => claims(one, event))
      for (const [where] of having) mark(where, event)
      if (owners.length && !having.length) failures.push(`${owners.map(([where]) => where).join(', ')} events: ${scripts.join(', ')} sent ${event}, which is in none of the entries`)
    }
  }
  for (const [where, one] of [...htmlEntries, ...bladeEntries, ...present.filter(([name]) => name.startsWith('astro/'))]) {
    if (!one.api.events.length || one.signatures.not_read.includes('events')) continue
    if (one.api.events.every((event) => seenBy.get(where)?.has(event))) (verified[where] ??= {}).events = 'events'
  }
  // What they carried. An event counts as compared where every call tells its `detail`; the others are named in `left`.
  const checks = {}
  for (const [where, one] of [...htmlEntries, ...bladeEntries, ...present.filter(([name]) => name.startsWith('astro/'))]) {
    const events = Object.keys(one.signatures.events ?? {})
    const left = []
    const wrong = []
    for (const event of events) {
      const said = sentBy(one.signatures.events[event])
      const lines = (payloads.get(where) ?? []).filter((line) => line.event === event)
      for (const line of lines) if (said.length && !said.some((call) => fitsCall(line, call))) wrong.push(`${event} was sent with ${JSON.stringify(line.detail)}${line.cancelable ? ', cancelable' : ''}, and no call of the entry says so`)
      if (!lines.length || !said.length || said.some((call) => call.detail === null || call.more || call.cancelable === null)) left.push(event)
    }
    if (wrong.length) failures.push(...wrong.map((text) => `${where} event_signatures: ${text}`))
    else if (left.length < events.length) checks[where] = { event_signatures: { by: 'sent', ...(left.length && { left: left.sort() }) } }
  }
  const claimed = new Set(htmlEntries.flatMap(([, one]) => one.api.events))
  for (const event of evidence.readmeEvents) if (!claimed.has(event)) failures.push(`html events: the README has ${event}, no entry does`)

  // Every value that a package exports is a component of an entry, a function of an entry, or general.
  for (const [adapter, general] of Object.entries(GENERAL)) {
    const have = new Set(present.filter(([where]) => where.startsWith(`${adapter}/`)).flatMap(([, one]) => [one.source.export, ...(one.exports ?? []).map((item) => item.name)]))
    for (const name of evidence.exports[adapter]) if (!have.has(name) && !general.includes(name)) failures.push(`${adapter} functions: the package exports ${name}, no entry names it`)
    for (const [where, one] of present) if (where.startsWith(`${adapter}/`)) check(where, 'import', 'package', beside([one.source.export, ...(one.exports ?? []).map((item) => item.name)], new Set(evidence.exports[adapter]), 'the package does not export'))
  }
  return { failures: [...new Set(failures)].sort(), verified, checks }
}

/** One fault of each kind that the review of 2026-12-29 found, put into a copy of an entry. The verifier must report every one. */
export const MUTATIONS = {
  'an event is gone': { entry: 'blade/popconfirm', change: (one) => (one.api.events = one.api.events.filter((event) => event !== 'confirm')) },
  'an event of the HTML script is gone': { entry: 'html/toggle-button', change: (one) => (one.api.events = []) },
  'an event of a Vue component is gone': { entry: 'vue/select', change: (one) => (one.api.events = one.api.events.filter((event) => event !== 'deselect')) },
  'the detail of an event has another name': { entry: 'html/table', change: (one) => (one.signatures.events['ispa:select'].calls = ["new CustomEvent('ispa:select', { bubbles: true, detail: { keys: this.selected } })"]) },
  'the detail of an event is left out': { entry: 'blade/toggle-button', change: (one) => (one.signatures.events['ispa-toggle-button-change'].calls = ["new CustomEvent('ispa-toggle-button-change', { bubbles: true })"]) },
  'an event that can be prevented does not say so': { entry: 'html/toggle-button', change: (one) => (one.signatures.events['ispa:toggle'].calls = ["new CustomEvent('ispa:toggle', { bubbles: true, detail: next })"]) },
  'a native handler counts as an event': { entry: 'react/select', change: (one) => one.api.events.push('onSelect') },
  'a native handler counts as an event in Svelte': { entry: 'svelte/alert', change: (one) => one.api.events.push('onclose') },
  'the custom element is another one': { entry: 'html/date-picker', change: (one) => Object.assign(one, { source: { ...one.source, tag: null }, use: 'class="ispa-date-picker"' }) },
  'the script is not imported': { entry: 'html/toggle-button', change: (one) => (one.import = null) },
  'a function of the package is gone': { entry: 'vue/toast', change: (one) => (one.exports = one.exports.filter((item) => item.name !== 'message')) },
  'the stylesheet is gone': { entry: 'html/checkbox-group', change: (one) => (one.styles = null) },
  'a stylesheet is made up': { entry: 'html/select', change: (one) => (one.styles = '@ispa-tech/element-css/select-box.css') },
  'a slot with a name of the run time is the default slot': { entry: 'vue/code-block', change: (one) => Object.assign(one, { api: { ...one.api, slots: ['default'] }, signatures: { ...one.signatures, not_read: [] } }) },
  'a slot that the parent draws is missing': { entry: 'vue/tab-panel', change: (one) => Object.assign(one.api, { slots: ['default'], missing: { ...one.api.missing, slots: ['tab'] } }) },
  'a slot that the comment of a view names is missing': { entry: 'blade/popover', change: (one) => Object.assign(one.api, { slots: ['default'], missing: { ...one.api.missing, slots: ['title', 'content'] } }) },
  'a slot that only a script of Astro renders is missing': { entry: 'astro/spin', change: (one) => Object.assign(one.api, { slots: ['default'], missing: { ...one.api.missing, slots: ['indicator'] } }) },
  'the counted slots of a view are not mentioned': { entry: 'blade/code-block', change: (one) => (one.signatures.not_read = one.signatures.not_read.filter((name) => name !== 'slots')) },
  'a slot of the types is missing': { entry: 'react/drawer', change: (one) => (one.api.missing.slots = ['extra']) },
  'a prop is gone': { entry: 'react/modal', change: (one) => (one.api.props = one.api.props.filter((prop) => prop !== 'open')) },
  'a member is made up': { entry: 'vue/select', change: (one) => (one.signatures.exposed = { ...one.signatures.exposed, reset: '() => void' }) },
}

/** The names of the faults that the verifier did not report. */
export function selfTest(details, evidence) {
  const before = new Set(verify(details, evidence).failures)
  return Object.entries(MUTATIONS).flatMap(([title, { entry, change }]) => {
    const copy = structuredClone(details[entry])
    change(copy)
    if (JSON.stringify(copy) === JSON.stringify(details[entry])) return [`${title}: the fault changed nothing in ${entry}`]
    return verify({ ...details, [entry]: copy }, evidence).failures.some((one) => !before.has(one)) ? [] : [title]
  })
}
