/**
 * What the playground can change, and the code that belongs to it. One definition for each component; the preview, the code
 * and the documentation site read the same one. This file imports nothing, because the site takes a copy of it.
 *
 * Nothing here is guessed. `tests/registry.test.ts` compares every name, value, default and note with the component registry.
 */

export const frameworks = ['vue', 'react', 'blade'] as const
export type Framework = (typeof frameworks)[number]
export type Value = string | boolean
export type Values = Record<string, Value>

/** How a framework spells a control. */
export type Spelling = {
  name: string
  /** What the prop gets, where that is not the value itself. */
  map?: Record<string, unknown>
  /** Values that this framework does not have. */
  without?: readonly string[]
  /** The words of the registry about it. */
  note?: string
}
/** The framework does not have it. `note` holds the words of the registry, when it says more than that. */
export type Absent = { absent: true; note?: string }

export type Control = {
  /** The name in the address, and in the contract. */
  id: string
  /** The first one is the default. A list of `false` and `true` is a checkbox. */
  values: readonly Value[]
  in: Record<Framework, Spelling | Absent>
}

/** The places in a template that depend on the controls: written out in the code, read from `p` in the preview. */
export type Holes = {
  /** The attributes of a tag, with a space before them. */
  attrs: string
  /** The entries of an object, with a comma before them. */
  options: string
  /** Text of one control: `code` gets the prop value, `preview` is the expression that reads it. */
  pick: (id: string, code: (value: unknown) => string, preview: string) => string
}

export type Definition = {
  id: string
  title: string
  /** `top` leaves room below for a list or a calendar that opens. */
  place: 'center' | 'top' | 'fill'
  controls: readonly Control[]
  code: Record<Framework, (hole: Holes) => string>
  /** What the registry says about the component in a framework, when it is not simply available. */
  notes?: Partial<Record<Framework, { status: 'missing' | 'unverified'; note: string }>>
}

const everywhere = (name: string): Control['in'] => ({ vue: { name }, react: { name }, blade: { name } })
const absent = (note?: string): Absent => ({ absent: true, ...(note && { note }) })
const toggle = (id: string, spelled: Partial<Control['in']> = {}): Control => ({ id, values: [false, true], in: { ...everywhere(id), ...spelled } })
/** A toggle that is on until it is turned off. */
const toggleOff = (id: string, spelled: Partial<Control['in']> = {}): Control => ({ id, values: [true, false], in: { ...everywhere(id), ...spelled } })
/** A boolean that does something of its own when it is left out. */
const leftOut = (id: string): Control => {
  const spelling = { name: id, map: { true: true, false: false } }
  return { id, values: ['', 'true', 'false'], in: { vue: spelling, react: spelling, blade: spelling } }
}
const choice = (id: string, values: readonly string[], spelled: Partial<Control['in']> = {}): Control => ({ id, values, in: { ...everywhere(id), ...spelled } })

const size = choice('size', ['base', 'xs', 'sm', 'md', 'lg'])
const status = choice('status', ['', 'error', 'warning'])

const vue = (names: string, script: string, template: string) =>
  `<script setup lang="ts">
import { ${names} } from '@ispa-tech/element-vue'
${script ? `${script}\n` : ''}</script>

<template>
${template}
</template>
`

/** Every component of the React package has a stylesheet of its own. */
const react = (names: string, styles: string, body: string, before = '') =>
  `import '@ispa-tech/element-css/tokens.css'
${styles
  .split(' ')
  .map((name) => `import '@ispa-tech/element-css/${name}.css'\n`)
  .join('')}import { ${names} } from '@ispa-tech/element-react'
${before.includes('useState') || body.includes('useState') ? `import { useState } from 'react'\n` : ''}${before ? `\n${before}\n` : ''}
export default function Example() {
${body}
}
`

export const definitions: readonly Definition[] = [
  {
    id: 'button',
    title: 'Button',
    place: 'center',
    controls: [
      choice('variant', ['default', 'primary', 'ghost', 'success', 'warning', 'danger', 'info', 'link', 'text', 'dashed', 'solid-green', 'outline-green'], {
        react: { name: 'variant', without: ['solid-green', 'outline-green'], note: 'The other names of these looks work. The values that it does not draw are in `unsupported_values`.' },
      }),
      size,
      toggle('disabled'),
      toggle('loading'),
      toggle('glow', { react: absent() }),
    ],
    code: {
      vue: ({ attrs }) => vue('IButton', '', `  <IButton${attrs}>Save</IButton>`),
      react: ({ attrs }) => react('IButton', 'button', `  return <IButton${attrs}>Save</IButton>`),
      blade: ({ attrs }) => `<x-ispa::button${attrs}>Save</x-ispa::button>\n`,
    },
  },
  {
    id: 'input',
    title: 'Input',
    place: 'center',
    controls: [choice('type', ['text', 'password', 'search', 'email', 'number']), size, status, toggle('disabled'), toggle('allowClear')],
    code: {
      vue: ({ attrs }) =>
        vue('IInput', `import { ref } from 'vue'\n\nconst name = ref('')`, `  <label for="name">Name</label>\n  <IInput id="name" v-model="name" placeholder="Ada Lovelace"${attrs} />`),
      react: ({ attrs }) =>
        react(
          'IInput',
          'input',
          `  const [name, setName] = useState('')
  return (
    <>
      <label htmlFor="name">Name</label>
      <IInput id="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Ada Lovelace"${attrs} />
    </>
  )`,
        ),
      blade: ({ attrs }) => `<label for="name">Name</label>\n<x-ispa::input id="name" name="name" placeholder="Ada Lovelace"${attrs} />\n`,
    },
  },
  {
    id: 'select',
    title: 'Select',
    place: 'top',
    controls: [
      choice('mode', ['', 'multiple', 'tags'], {
        react: { name: 'multiple', map: { multiple: true }, without: ['tags'], note: 'Several values. There is no mode for typed values (`tags`).' },
      }),
      size,
      status,
      toggle('disabled'),
      toggle('loading'),
    ],
    code: {
      vue: ({ attrs }) =>
        vue(
          'ISelect',
          `import { ref } from 'vue'

const city = ref()
const cities = [
  { value: 'hue', label: 'Hue' },
  { value: 'hanoi', label: 'Hanoi' },
  { value: 'dalat', label: 'Da Lat' },
]`,
          `  <ISelect v-model="city" :options="cities" placeholder="Choose a city" aria-label="City"${attrs} />`,
        ),
      react: ({ attrs }) =>
        react(
          'ISelect',
          'select',
          `  return <ISelect options={cities} placeholder="Choose a city" aria-label="City"${attrs} />`,
          `const cities = [
  { value: 'hue', label: 'Hue' },
  { value: 'hanoi', label: 'Hanoi' },
  { value: 'dalat', label: 'Da Lat' },
]`,
        ),
      blade: ({ attrs }) => `@php
    $cities = [
        ['value' => 'hue', 'label' => 'Hue'],
        ['value' => 'hanoi', 'label' => 'Hanoi'],
        ['value' => 'dalat', 'label' => 'Da Lat'],
    ];
@endphp

<x-ispa::select name="city" :options="$cities" placeholder="Choose a city" aria-label="City"${attrs} />
`,
    },
  },
  {
    id: 'checkbox',
    title: 'Checkbox',
    place: 'center',
    controls: [toggle('indeterminate'), toggle('disabled')],
    code: {
      vue: ({ attrs }) => vue('ICheckbox', `import { ref } from 'vue'\n\nconst agreed = ref(false)`, `  <ICheckbox v-model="agreed"${attrs}>I agree to the terms</ICheckbox>`),
      react: ({ attrs }) =>
        react(
          'ICheckbox',
          'checkbox',
          `  const [agreed, setAgreed] = useState(false)
  return (
    <ICheckbox checked={agreed} onChange={(event) => setAgreed(event.target.checked)}${attrs}>
      I agree to the terms
    </ICheckbox>
  )`,
        ),
      blade: ({ attrs }) => `<x-ispa::checkbox name="terms"${attrs}>I agree to the terms</x-ispa::checkbox>\n`,
    },
  },
  {
    id: 'switch',
    title: 'Switch',
    place: 'center',
    controls: [
      choice('colorOn', ['success', 'default', 'secondary', 'primary', 'warning', 'danger', 'info']),
      choice('size', ['default', 'small', 'big']),
      toggle('disabled'),
      toggle('loading'),
      toggle('showIcon'),
    ],
    code: {
      vue: ({ attrs }) => vue('ISwitch', `import { ref } from 'vue'\n\nconst on = ref(true)`, `  <ISwitch v-model="on" title="Two-step sign-in"${attrs} />`),
      react: ({ attrs }) =>
        react('ISwitch', 'switch', `  const [on, setOn] = useState(true)\n  return <ISwitch value={on} onChange={setOn} title="Two-step sign-in"${attrs} />`),
      blade: ({ attrs }) => `<x-ispa::switch name="two_step" :model-value="true" title="Two-step sign-in"${attrs} />\n`,
    },
  },
  {
    id: 'tag',
    title: 'Tag',
    place: 'center',
    controls: [
      choice('color', ['default', 'success', 'processing', 'warning', 'error', 'magenta', 'volcano', 'gold', 'lime', 'cyan', 'geekblue', 'purple']),
      toggle('closable'),
      toggleOff('bordered'),
    ],
    code: {
      vue: ({ attrs }) => vue('ITag', '', `  <ITag${attrs}>Published</ITag>`),
      react: ({ attrs }) => react('ITag', 'tag', `  return <ITag${attrs}>Published</ITag>`),
      blade: ({ attrs }) => `<x-ispa::tag${attrs}>Published</x-ispa::tag>\n`,
    },
  },
  {
    id: 'alert',
    title: 'Alert',
    place: 'center',
    controls: [choice('variant', ['default', 'info', 'success', 'warning', 'danger']), toggle('accent'), toggle('dismissible'), toggleOff('showIcon')],
    code: {
      vue: ({ attrs }) => vue('IAlert', '', `  <IAlert title="The import has finished"${attrs}>42 contacts were added.</IAlert>`),
      react: ({ attrs }) => react('IAlert', 'alert', `  return (\n    <IAlert title="The import has finished"${attrs}>\n      42 contacts were added.\n    </IAlert>\n  )`),
      blade: ({ attrs }) => `<x-ispa::alert title="The import has finished"${attrs}>42 contacts were added.</x-ispa::alert>\n`,
    },
  },
  {
    id: 'modal',
    title: 'Modal',
    place: 'center',
    controls: [
      choice('okType', ['primary', 'danger', 'default']),
      toggle('centered'),
      toggle('fullscreen', { react: absent() }),
      toggle('confirmLoading', { react: absent('Return a promise; there is no prop.') }),
      toggleOff('closable'),
      toggleOff('maskClosable'),
    ],
    code: {
      vue: ({ attrs }) =>
        vue(
          'IButton, IModal',
          `import { ref } from 'vue'\n\nconst open = ref(false)`,
          `  <IButton @click="open = true">Rename</IButton>
  <IModal v-model="open" title="Rename the tag" ok-text="Save" @ok="open = false"${attrs}>
    <p>The new name is shown at once.</p>
  </IModal>`,
        ),
      react: ({ attrs }) =>
        react(
          'IButton, IModal',
          'button modal',
          `  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  return (
    <>
      <IButton onClick={() => setOpen(true)}>Rename</IButton>
      <IModal open={open} title="Rename the tag" okText="Save" onOk={close} onClose={close}${attrs}>
        <p>The new name is shown at once.</p>
      </IModal>
    </>
  )`,
        ),
      blade: ({ attrs }) => `<x-ispa::button x-data x-on:click="$dispatch('ispa-dialog-open', { id: 'rename' })">Rename</x-ispa::button>

<x-ispa::modal id="rename" title="Rename the tag" ok-text="Save"${attrs}>
    <p>The new name is shown at once.</p>
</x-ispa::modal>
`,
    },
  },
  {
    id: 'drawer',
    title: 'Drawer',
    place: 'center',
    controls: [choice('placement', ['right', 'left', 'top', 'bottom']), toggleOff('closable'), toggleOff('maskClosable'), toggle('destroyOnClose', { blade: absent() })],
    code: {
      vue: ({ attrs }) =>
        vue(
          'IButton, IDrawer',
          `import { ref } from 'vue'\n\nconst open = ref(false)`,
          `  <IButton @click="open = true">Edit post</IButton>
  <IDrawer v-model="open" title="Edit post"${attrs}>
    <p>The page behind waits.</p>
  </IDrawer>`,
        ),
      react: ({ attrs }) =>
        react(
          'IButton, IDrawer',
          'button drawer',
          `  const [open, setOpen] = useState(false)
  return (
    <>
      <IButton onClick={() => setOpen(true)}>Edit post</IButton>
      <IDrawer open={open} title="Edit post" onClose={() => setOpen(false)}${attrs}>
        <p>The page behind waits.</p>
      </IDrawer>
    </>
  )`,
        ),
      blade: ({ attrs }) => `<x-ispa::button x-data x-on:click="$dispatch('ispa-dialog-open', { id: 'edit' })">Edit post</x-ispa::button>

<x-ispa::drawer id="edit" title="Edit post"${attrs}>
    <p>The page behind waits.</p>
</x-ispa::drawer>
`,
    },
  },
  {
    id: 'table',
    title: 'Table',
    place: 'fill',
    controls: [
      choice('size', ['large', 'middle', 'small']),
      toggle('loading'),
      toggle('rowSelection', {
        vue: { name: 'rowSelection', map: { true: {} } },
        react: { name: 'rowSelection', map: { true: {} }, note: 'Checkboxes only, with these two fields.' },
        blade: { name: 'rowSelection', map: { true: {} }, note: 'A form posts the keys under `row-selection-name`.' },
      }),
      toggleOff('showHeader', { react: absent() }),
    ],
    code: {
      vue: ({ attrs }) =>
        vue(
          'ITable',
          `
const columns = [
  { key: 'name', title: 'Name', dataIndex: 'name' },
  { key: 'role', title: 'Role', dataIndex: 'role' },
]
const people = [
  { id: 1, name: 'Ada', role: 'Editor' },
  { id: 2, name: 'Grace', role: 'Owner' },
  { id: 3, name: 'Linus', role: 'Reader' },
]`,
          `  <ITable :columns="columns" :data-source="people" row-key="id" :pagination="false"${attrs} />`,
        ),
      react: ({ attrs }) =>
        react(
          'ITable',
          'table',
          `  return <ITable columns={columns} dataSource={people} rowKey="id" pagination={false}${attrs} />`,
          `const columns = [
  { key: 'name', title: 'Name', dataIndex: 'name' },
  { key: 'role', title: 'Role', dataIndex: 'role' },
]
const people = [
  { id: 1, name: 'Ada', role: 'Editor' },
  { id: 2, name: 'Grace', role: 'Owner' },
  { id: 3, name: 'Linus', role: 'Reader' },
]`,
        ),
      blade: ({ attrs }) => `@php
    $columns = [
        ['key' => 'name', 'title' => 'Name', 'dataIndex' => 'name'],
        ['key' => 'role', 'title' => 'Role', 'dataIndex' => 'role'],
    ];
    $people = [
        ['id' => 1, 'name' => 'Ada', 'role' => 'Editor'],
        ['id' => 2, 'name' => 'Grace', 'role' => 'Owner'],
        ['id' => 3, 'name' => 'Linus', 'role' => 'Reader'],
    ];
@endphp

<x-ispa::table :columns="$columns" :data-source="$people" row-key="id" :pagination="false"${attrs} />
`,
    },
  },
  {
    id: 'pagination',
    title: 'Pagination',
    place: 'center',
    controls: [choice('size', ['base', 'xs']), toggle('disabled'), toggle('simple'), toggle('showLessItems'), leftOut('showSizeChanger')],
    code: {
      vue: ({ attrs }) => vue('IPagination', `import { ref } from 'vue'\n\nconst page = ref(2)`, `  <IPagination v-model="page" :total="90"${attrs} />`),
      react: ({ attrs }) =>
        react('IPagination', 'pagination', `  const [page, setPage] = useState(2)\n  return <IPagination current={page} total={90} onChange={(next) => setPage(next)}${attrs} />`),
      blade: ({ attrs }) => `<x-ispa::pagination :model-value="2" :total="90"${attrs} />\n`,
    },
  },
  {
    id: 'date-picker',
    title: 'Date picker',
    place: 'top',
    controls: [choice('picker', ['date', 'week', 'month', 'quarter', 'year']), size, status, toggle('disabled')],
    code: {
      vue: ({ attrs }) =>
        vue('IDatePicker', `import { ref } from 'vue'\n\nconst due = ref('2026-12-14')`, `  <IDatePicker v-model="due" value-format="YYYY-MM-DD" aria-label="Due date"${attrs} />`),
      react: ({ attrs }) =>
        react(
          'IDatePicker',
          'picker picker-panel picker-calendar picker-cell date-picker',
          `  const [due, setDue] = useState<Date | null>(new Date(2026, 11, 14))
  return <IDatePicker value={due} onChange={setDue} aria-label="Due date"${attrs} />`,
        ),
      blade: ({ attrs }) => `<x-ispa::date-picker name="due" model-value="2026-12-14" aria-label="Due date"${attrs} />\n`,
    },
  },
  {
    id: 'form-item',
    title: 'Form item',
    place: 'center',
    controls: [
      choice('validateStatus', ['', 'error', 'warning', 'success', 'validating'], {
        react: { name: 'status', without: ['validating'], note: 'There is no `validating`.' },
      }),
      toggle('required'),
      choice('labelSpacing', ['default', 'tight', 'none'], { react: absent() }),
    ],
    code: {
      vue: ({ attrs }) =>
        vue('IFormItem, IInput', '', `  <IFormItem label="Name" html-for="name" help="As on the card"${attrs}>\n    <IInput id="name" />\n  </IFormItem>`),
      react: ({ attrs }) =>
        react('IFormItem, IInput', 'form-item input', `  return (\n    <IFormItem label="Name" help="As on the card"${attrs}>\n      <IInput />\n    </IFormItem>\n  )`),
      blade: ({ attrs }) => `<x-ispa::form-item label="Name" html-for="name" help="As on the card"${attrs}>\n    <x-ispa::input id="name" name="name" />\n</x-ispa::form-item>\n`,
    },
  },
  {
    id: 'toast',
    title: 'Toast',
    place: 'center',
    controls: [
      choice('message', ['success', 'info', 'warning', 'error', 'loading'], { blade: { name: '$ispaToast' } }),
      choice('duration', ['', '0', '8'], {
        vue: { name: 'duration', map: { 0: 0, 8: 8 } },
        react: { name: 'duration', map: { 0: 0, 8: 8 } },
        blade: { name: 'duration', map: { 0: 0, 8: 8 } },
      }),
    ],
    code: {
      vue: ({ pick }) =>
        vue(
          'IButton, IToast, message',
          '',
          `  <!-- Once, near the root of the application. -->
  <IToast />
  <IButton @click="message${pick('message', (type) => `.${type ?? 'success'}`, `[(p.message ?? 'success') as 'success']`)}('The post is saved'${pick('duration', (seconds) => (seconds === undefined ? '' : `, ${seconds}`), ', p.duration')})">Save</IButton>`,
        ),
      react: ({ pick }) =>
        react(
          'IButton, IToast, message',
          'button toast',
          `  return (
    <>
      {/* Once, near the root of the application. */}
      <IToast />
      <IButton onClick={() => message${pick('message', (type) => `.${type ?? 'success'}`, `[(p.message ?? 'success') as 'success']`)}('The post is saved'${pick('duration', (seconds) => (seconds === undefined ? '' : `, ${seconds}`), ', p.duration')})}>Save</IButton>
    </>
  )`,
        ),
      blade: ({ pick }) => `{{-- Once, in the layout. --}}
<x-ispa::toast />

<x-ispa::button x-data x-on:click="$ispaToast.${pick('message', (type) => `${type ?? 'success'}`, '')}('The post is saved'${pick('duration', (seconds) => (seconds === undefined ? '' : `, ${seconds}`), '')})">Save</x-ispa::button>
`,
    },
    notes: { blade: { status: 'unverified', note: 'no example of this package is run by a test' } },
  },
  {
    id: 'confirm',
    title: 'Confirm',
    place: 'center',
    controls: [
      choice('okType', ['primary', 'danger'], { blade: { name: 'x-ispa-confirm.danger' } }),
      choice('type', ['confirm', 'info', 'success', 'warning', 'error'], { blade: absent() }),
      toggleOff('okCancel', { blade: absent() }),
    ],
    code: {
      vue: ({ options }) =>
        vue(
          'confirm, IButton, IConfirm',
          `import { ref } from 'vue'

const posts = ref(3)
const remove = () =>
  confirm({ title: 'Delete this post?', content: 'It cannot be restored.', okText: 'Delete', onOk: () => (posts.value -= 1)${options} })`,
          `  <!-- Once, near the root of the application. -->
  <IConfirm />
  <IButton @click="remove">Delete a post</IButton>
  <p>Posts: {{ posts }}</p>`,
        ),
      react: ({ options }) =>
        react(
          'confirm, IButton, IConfirm',
          'button confirm',
          `  const [posts, setPosts] = useState(3)
  const remove = () =>
    confirm({ title: 'Delete this post?', content: 'It cannot be restored.', okText: 'Delete', onOk: () => setPosts((all) => all - 1)${options} })
  return (
    <>
      {/* Once, near the root of the application. */}
      <IConfirm />
      <IButton onClick={remove}>Delete a post</IButton>
      <p>Posts: {posts}</p>
    </>
  )`,
        ),
      blade: ({ pick }) => `<form method="post" action="/posts/3/delete">
    @csrf
    <x-ispa::button native-type="submit" x-data x-ispa-confirm${pick('okType', (type) => (type === 'danger' ? '.danger' : ''), '')}="'Delete this post?'">Delete the post</x-ispa::button>
</form>
`,
    },
    notes: { blade: { status: 'missing', note: 'no packages/blade view confirm.blade.php; the Alpine plugin has x-ispa-confirm, $ispaConfirm' } },
  },
]

export const definitionOf = (id: string) => definitions.find((one) => one.id === id)

export const isAbsent = (spelling: Spelling | Absent): spelling is Absent => 'absent' in spelling

/** Whether the framework can do this value. The default value is what it does without the prop. */
export function supports(control: Control, framework: Framework, value: Value) {
  const spelling = control.in[framework]
  if (value === control.values[0]) return true
  return !isAbsent(spelling) && !spelling.without?.includes(String(value))
}

/** The values as the framework can have them: what is not supported there falls back to its default. */
export function effective(definition: Definition, framework: Framework, values: Values): Values {
  return Object.fromEntries(
    definition.controls.map((control) => {
      const value = values[control.id] ?? control.values[0]
      return [control.id, control.values.includes(value) && supports(control, framework, value) ? value : control.values[0]]
    }),
  )
}

/** The props, under the names of the framework, that differ from the default. */
export function propsOf(definition: Definition, framework: Framework, values: Values): Record<string, unknown> {
  const now = effective(definition, framework, values)
  return Object.fromEntries(
    definition.controls.flatMap((control) => {
      const spelling = control.in[framework]
      const value = now[control.id]
      if (isAbsent(spelling) || value === control.values[0]) return []
      return [[spelling.name, spelling.map ? spelling.map[String(value)] : value]]
    }),
  )
}

const kebab = (name: string) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)

function literal(value: unknown, framework: Framework): string {
  if (typeof value === 'string') return `'${value}'`
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value).map(([key, entry]) => (framework === 'blade' ? `'${key}' => ${literal(entry, framework)}` : `${key}: ${literal(entry, framework)}`))
    if (framework === 'blade') return `[${entries.join(', ')}]`
    return entries.length ? `{ ${entries.join(', ')} }` : '{}'
  }
  return String(value)
}

function attribute(name: string, value: unknown, framework: Framework) {
  const spelled = framework === 'react' ? name : kebab(name)
  if (typeof value === 'string') return `${spelled}="${value}"`
  if (value === true && framework !== 'blade') return spelled
  return framework === 'react' ? `${spelled}={${literal(value, framework)}}` : `:${spelled}="${literal(value, framework)}"`
}

/** The source that shows these values, as a file that builds. */
export function codeOf(definition: Definition, framework: Framework, values: Values): string {
  const props = propsOf(definition, framework, values)
  return definition.code[framework]({
    attrs: Object.entries(props)
      .map(([name, value]) => ` ${attribute(name, value, framework)}`)
      .join(''),
    options: Object.entries(props)
      .map(([name, value]) => `, ${name}: ${literal(value, framework)}`)
      .join(''),
    pick: (id, code) => {
      const spelling = definition.controls.find((control) => control.id === id)!.in[framework]
      return code(isAbsent(spelling) ? undefined : props[spelling.name])
    },
  })
}

/** The same source with `p` in the places of the props. The build makes the live previews of Vue and React from it. */
export function previewSource(definition: Definition, framework: 'vue' | 'react'): string {
  const holes: Holes = { attrs: framework === 'vue' ? ' v-bind="p"' : ' {...p}', options: ', ...p', pick: (_id, _code, preview) => preview }
  const source = definition.code[framework](holes)
  return framework === 'vue'
    ? source.replace('<script setup lang="ts">\n', '<script setup lang="ts">\nconst { p } = defineProps<{ p: Record<string, any> }>()\n')
    : source.replace('Example()', 'Example({ p }: { p: any })')
}

/** The name of one prepared Blade example. */
export const keyOf = (definition: Definition, values: Values) => {
  const now = effective(definition, 'blade', values)
  return definition.controls.map((control) => String(now[control.id])).join('|')
}

/** Every combination that Blade can have. */
export function combinations(definition: Definition): Values[] {
  return definition.controls.reduce<Values[]>(
    (all, control) => all.flatMap((values) => control.values.filter((value) => supports(control, 'blade', value)).map((value) => ({ ...values, [control.id]: value }))),
    [{}],
  )
}

export type State = { component: Definition; framework: Framework; values: Values; theme: 'light' | 'dark' | null }

/** Reads an address. Only known names and values count; anything else is the default. */
export function read(query: URLSearchParams): State {
  const component = definitionOf(query.get('component') ?? '') ?? definitions[0]
  const framework = frameworks.find((one) => one === query.get('framework')) ?? 'vue'
  const values = Object.fromEntries(
    component.controls.map((control) => [control.id, control.values.find((value) => String(value) === query.get(control.id)) ?? control.values[0]]),
  )
  const theme = query.get('theme')
  return { component, framework, values, theme: theme === 'light' || theme === 'dark' ? theme : null }
}

/** Writes the address: what is at its default is left out. */
export function write({ component, framework, values, theme }: State): URLSearchParams {
  const query = new URLSearchParams()
  if (component !== definitions[0]) query.set('component', component.id)
  if (framework !== 'vue') query.set('framework', framework)
  for (const control of component.controls) if (values[control.id] !== undefined && values[control.id] !== control.values[0]) query.set(control.id, String(values[control.id]))
  if (theme) query.set('theme', theme)
  return query
}
