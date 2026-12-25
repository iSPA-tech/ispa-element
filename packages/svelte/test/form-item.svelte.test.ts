// @vitest-environment jsdom
import { flushSync, mount, unmount } from 'svelte'
import { expect, it } from 'vitest'
import { IFormItem } from '../src/index.ts'

it('leaves the label the id that the script of a field gave it', () => {
  const props = $state({ label: 'City', for: 'city', help: '', status: undefined as string | undefined })
  const item = mount(IFormItem, { target: document.body, props })
  const label = document.querySelector('label')!
  // A select and a date picker name themselves by the label, and give it an id when it has none.
  label.id = 'ispa-1'
  props.status = 'error'
  props.help = 'Choose a city'
  flushSync()
  expect(document.body.textContent).toContain('Choose a city')
  expect(label.id).toBe('ispa-1')
  void unmount(item)
})
