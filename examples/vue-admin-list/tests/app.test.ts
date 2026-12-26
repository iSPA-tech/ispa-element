import { IspaElement } from '@ispa-tech/element-vue'
import { DOMWrapper, enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App.vue'
import EditForm from '../src/blocks/EditForm.vue'
import RecordList from '../src/blocks/RecordList.vue'
import { createFakeApi, samplePeople } from '../src/fake-api'
import { REGISTRY } from '../src/icons'
import { en } from '../src/locales/en'
import type { ListQuery, ListResult, Person } from '../src/types'

enableAutoUnmount(afterEach)
afterEach(() => (document.body.innerHTML = ''))
beforeEach(() => history.replaceState(null, '', '/'))

const global = { plugins: [[IspaElement, { icons: REGISTRY }] as [typeof IspaElement, object]] }
const body = () => new DOMWrapper(document.body)
const settle = async () => {
  for (let i = 0; i < 3; i++) {
    await new Promise((resolve) => setTimeout(resolve, 5))
    await flushPromises()
  }
}
const deferred = <T>() => {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((done) => (resolve = done))
  return { promise, resolve }
}

const listProps = (load: (query: ListQuery) => Promise<ListResult>, query: ListQuery) => ({
  query,
  load,
  pageSize: 10,
  locale: 'en-GB',
  roles: en.roles,
  statuses: en.statuses,
  text: en.list,
  onLoaded: vi.fn(),
  onPageChange: vi.fn(),
  onClearFilters: vi.fn(),
  onEdit: vi.fn(),
})

describe('RecordList', () => {
  it('drops the late answer of an older request', async () => {
    const [first, second] = [samplePeople()[0]!, samplePeople()[1]!]
    const answers = [deferred<ListResult>(), deferred<ListResult>()]
    let call = 0
    const wrapper = mount(RecordList, { global, props: listProps(() => answers[call++]!.promise, { q: '', status: '', page: 1 }) })
    await wrapper.setProps({ query: { q: 'briar', status: '', page: 1 } })
    answers[1]!.resolve({ rows: [second], total: 1 })
    await settle()
    answers[0]!.resolve({ rows: [first], total: 1 })
    await settle()
    expect(wrapper.text()).toContain(second.name)
    expect(wrapper.text()).not.toContain(first.name)
  })

  it('tells "no records yet" apart from "no match"', async () => {
    const none = () => Promise.resolve({ rows: [], total: 0 })
    const wrapper = mount(RecordList, { global, props: listProps(none, { q: '', status: '', page: 1 }) })
    await settle()
    expect(wrapper.text()).toContain(en.list.noneTitle)
    expect(wrapper.find('[data-test="empty-clear"]').exists()).toBe(false)
    await wrapper.setProps({ query: { q: 'nobody', status: '', page: 1 } })
    await settle()
    expect(wrapper.text()).toContain(en.list.noMatchTitle)
    await wrapper.get('[data-test="empty-clear"]').trigger('click')
    expect(wrapper.props('onClearFilters')).toHaveBeenCalledOnce()
  })

  it('offers a retry after an error', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ rows: [samplePeople()[0]], total: 1 })
    const wrapper = mount(RecordList, { global, props: listProps(load, { q: '', status: '', page: 1 }) })
    await settle()
    expect(wrapper.text()).toContain(en.list.failed)
    await wrapper.get('[data-test="retry"]').trigger('click')
    await settle()
    expect(wrapper.text()).toContain(samplePeople()[0]!.name)
  })
})

const person = samplePeople()[0]!
const mountEdit = async (save: (next: Person) => Promise<Person>) => {
  const props = { recordId: person.id, roles: en.roles, statuses: en.statuses, text: en.edit, load: () => Promise.resolve({ ...person }), save, onClose: vi.fn(), onSaved: vi.fn() }
  mount(EditForm, { global, props, attachTo: document.body })
  await settle()
  return props
}
const nameInput = () => body().get<HTMLInputElement>('#edit_name')
const submit = () => body().get('dialog form').trigger('submit')

describe('EditForm', () => {
  it('sends once when save is pressed twice', async () => {
    const answer = deferred<Person>()
    const save = vi.fn(() => answer.promise)
    const props = await mountEdit(save)
    void submit()
    void submit()
    await settle()
    expect(save).toHaveBeenCalledOnce()
    answer.resolve(person)
    await settle()
    expect(props.onSaved).toHaveBeenCalledOnce()
  })

  it('keeps what was typed after a failed save, and retries', async () => {
    const save = vi.fn((next: Person) => Promise.resolve(next)).mockRejectedValueOnce(new Error('offline'))
    const props = await mountEdit(save)
    await nameInput().setValue('Typed Name')
    await submit()
    await settle()
    expect(body().text()).toContain(en.edit.saveFailed)
    expect(nameInput().element.value).toBe('Typed Name')
    await body().get('[data-test="save-retry"]').trigger('click')
    await settle()
    expect(save).toHaveBeenCalledTimes(2)
    expect(props.onSaved).toHaveBeenCalledOnce()
  })

  it('asks before closing with unsaved changes', async () => {
    const props = await mountEdit((next) => Promise.resolve(next))
    await nameInput().setValue('Typed Name')
    await body().get('[data-test="cancel"]').trigger('click')
    expect(props.onClose).not.toHaveBeenCalled()
    expect(body().text()).toContain(en.edit.discardTitle)
    await body().get('[data-test="discard"]').trigger('click')
    expect(props.onClose).toHaveBeenCalledOnce()
  })
})

describe('App', () => {
  const mountApp = async () => {
    const wrapper = mount(App, { global, props: { api: createFakeApi({ delay: 0 }), messages: en }, attachTo: document.body })
    await settle()
    return wrapper
  }

  it('goes back to page 1 when the filters are cleared', async () => {
    history.replaceState(null, '', '/?status=active&page=3')
    const wrapper = await mountApp()
    expect(wrapper.get('[aria-current="page"]').text()).toBe('3')
    await wrapper.get('[data-test="clear"]').trigger('click')
    await settle()
    expect(location.search).toBe('')
    expect(wrapper.get('[aria-current="page"]').text()).toBe('1')
    expect(wrapper.get('[data-test="count"]').text()).toBe('48 results')
  })

  it('keeps filters and page after a save and returns the focus to the row', async () => {
    history.replaceState(null, '', '/?status=active&page=2')
    const wrapper = await mountApp()
    const button = wrapper.get<HTMLButtonElement>('[data-edit-id]')
    const id = button.attributes('data-edit-id')
    await button.trigger('click')
    await settle()
    await nameInput().setValue('Renamed Sample')
    await submit()
    await settle()
    expect(location.search).toBe('?status=active&page=2')
    expect(wrapper.text()).toContain('Renamed Sample')
    expect(document.activeElement?.getAttribute('data-edit-id')).toBe(id)
  })

  it('says so and moves to the next row when the saved record leaves the filters', async () => {
    history.replaceState(null, '', '/?q=alder')
    const wrapper = await mountApp()
    const [first, second] = wrapper.findAll<HTMLButtonElement>('[data-edit-id]')
    const nextId = second!.attributes('data-edit-id')
    await first!.trigger('click')
    await settle()
    await nameInput().setValue('Renamed Person')
    await body().get('dialog form').trigger('submit')
    await settle()
    expect(body().text()).toContain(en.edit.savedHidden)
    expect(wrapper.text()).not.toContain('Alder Sample')
    expect(document.activeElement?.getAttribute('data-edit-id')).toBe(nextId)
  })
})
