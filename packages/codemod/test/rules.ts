import { createRules, type ReplaceSource } from '../src/index.ts'

/** The `replaces` blocks the tests run on: shaped like contract front matter, reduced to what the codemod reads. */
export const SOURCES: ReplaceSource[] = [
  {
    id: 'tag',
    replaces: { antd: 'a-tag', props: { color: 'variant', closable: 'dismissible' }, events: { close: 'dismiss' }, slots: { icon: 'icon' }, unsupported: ['bordered'] },
  },
  { id: 'switch', replaces: { antd: 'a-switch', props: { checked: 'modelValue', checkedValue: 'valueOn', disabled: 'disabled' }, events: { change: 'change' }, slots: {}, unsupported: [] } },
  { id: 'empty', replaces: { antd: 'a-empty', props: { description: 'description' }, events: {}, slots: { default: 'action' }, unsupported: ['image'] } },
  { id: 'toast', replaces: { antd: 'message', props: {}, events: {}, slots: {}, unsupported: [] } },
  { id: 'notification', replaces: { antd: 'notification', props: {}, events: {}, slots: {}, unsupported: [] } },
  { id: 'confirm', replaces: { antd: 'Modal.confirm', props: {}, events: {}, slots: {}, unsupported: [] } },
  // A contract without a replaces block is ignored.
  { id: 'box' },
]

export const RULES = createRules(SOURCES)
