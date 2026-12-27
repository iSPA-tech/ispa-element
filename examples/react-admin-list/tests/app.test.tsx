import { act, fireEvent, render } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../src/App'
import { EditForm } from '../src/blocks/EditForm'
import { RecordList } from '../src/blocks/RecordList'
import { createFakeApi, samplePeople } from '../src/fake-api'
import { en } from '../src/locales/en'
import type { ListQuery, ListResult, Person } from '../src/types'
import { all, deferred, get, settle, text } from './helpers'

beforeEach(() => history.replaceState(null, '', '/'))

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
    const props = listProps(() => answers[call++]!.promise, { q: '', status: '', page: 1 })
    const view = render(<RecordList {...props} />)
    view.rerender(<RecordList {...props} query={{ q: 'briar', status: '', page: 1 }} />)
    answers[1]!.resolve({ rows: [second], total: 1 })
    await settle()
    answers[0]!.resolve({ rows: [first], total: 1 })
    await settle()
    expect(text()).toContain(second.name)
    expect(text()).not.toContain(first.name)
  })

  it('tells "no records yet" apart from "no match"', async () => {
    const none = () => Promise.resolve({ rows: [], total: 0 })
    const props = listProps(none, { q: '', status: '', page: 1 })
    const view = render(<RecordList {...props} />)
    await settle()
    expect(text()).toContain(en.list.noneTitle)
    expect(document.querySelector('[data-test="empty-clear"]')).toBeNull()
    view.rerender(<RecordList {...props} query={{ q: 'nobody', status: '', page: 1 }} />)
    await settle()
    expect(text()).toContain(en.list.noMatchTitle)
    fireEvent.click(get('[data-test="empty-clear"]'))
    expect(props.onClearFilters).toHaveBeenCalledOnce()
  })

  it('offers a retry after an error', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ rows: [samplePeople()[0]], total: 1 })
    render(<RecordList {...listProps(load, { q: '', status: '', page: 1 })} />)
    await settle()
    expect(text()).toContain(en.list.failed)
    fireEvent.click(get('[data-test="retry"]'))
    await settle()
    expect(text()).toContain(samplePeople()[0]!.name)
  })
})

const person = samplePeople()[0]!
const mountEdit = async (save: (next: Person) => Promise<Person>) => {
  const props = { recordId: person.id, roles: en.roles, statuses: en.statuses, text: en.edit, load: () => Promise.resolve({ ...person }), save, onClose: vi.fn(), onSaved: vi.fn() }
  render(<EditForm {...props} />)
  await settle()
  return props
}
const nameInput = () => get<HTMLInputElement>('#edit_name')
const type = (value: string) => fireEvent.change(nameInput(), { target: { value } })
const submit = () => act(() => void fireEvent.submit(get('dialog form')))

describe('EditForm', () => {
  it('sends once when save is pressed twice', async () => {
    const answer = deferred<Person>()
    const save = vi.fn(() => answer.promise)
    const props = await mountEdit(save)
    submit()
    submit()
    await settle()
    expect(save).toHaveBeenCalledOnce()
    answer.resolve(person)
    await settle()
    expect(props.onSaved).toHaveBeenCalledOnce()
  })

  it('keeps what was typed after a failed save, and retries', async () => {
    const save = vi.fn((next: Person) => Promise.resolve(next)).mockRejectedValueOnce(new Error('offline'))
    const props = await mountEdit(save)
    type('Typed Name')
    submit()
    await settle()
    expect(text()).toContain(en.edit.saveFailed)
    expect(nameInput().value).toBe('Typed Name')
    fireEvent.click(get('[data-test="save-retry"]'))
    await settle()
    expect(save).toHaveBeenCalledTimes(2)
    expect(props.onSaved).toHaveBeenCalledOnce()
  })

  it('asks before closing with unsaved changes', async () => {
    const props = await mountEdit((next) => Promise.resolve(next))
    type('Typed Name')
    fireEvent.click(get('[data-test="cancel"]'))
    await settle()
    expect(props.onClose).not.toHaveBeenCalled()
    expect(text()).toContain(en.edit.discardTitle)
    fireEvent.click(get('[data-test="discard"]'))
    expect(props.onClose).toHaveBeenCalledOnce()
  })
})

describe('App', () => {
  const mountApp = async () => {
    render(<App api={createFakeApi({ delay: 0 })} messages={en} />)
    await settle()
  }
  const editButtons = () => all<HTMLButtonElement>('[data-edit-id]')
  const press = async (button: HTMLButtonElement) => {
    button.focus()
    fireEvent.click(button)
    await settle()
  }

  it('goes back to page 1 when the filters are cleared', async () => {
    history.replaceState(null, '', '/?status=active&page=3')
    await mountApp()
    expect(get('[aria-current="page"]').textContent).toBe('3')
    fireEvent.click(get('[data-test="clear"]'))
    await settle()
    expect(location.search).toBe('')
    expect(get('[aria-current="page"]').textContent).toBe('1')
    expect(get('[data-test="count"]').textContent).toBe('48 results')
  })

  it('keeps filters and page after a save and returns the focus to the row', async () => {
    history.replaceState(null, '', '/?status=active&page=2')
    await mountApp()
    const button = editButtons()[0]!
    const id = button.getAttribute('data-edit-id')
    await press(button)
    type('Renamed Sample')
    submit()
    await settle()
    expect(location.search).toBe('?status=active&page=2')
    expect(text()).toContain('Renamed Sample')
    expect(document.activeElement?.getAttribute('data-edit-id')).toBe(id)
  })

  it('says so and moves to the next row when the saved record leaves the filters', async () => {
    history.replaceState(null, '', '/?q=alder')
    await mountApp()
    const [first, second] = editButtons()
    const nextId = second!.getAttribute('data-edit-id')
    await press(first!)
    type('Renamed Person')
    submit()
    await settle()
    expect(text()).toContain(en.edit.savedHidden)
    expect(text()).not.toContain('Alder Sample')
    expect(document.activeElement?.getAttribute('data-edit-id')).toBe(nextId)
  })
})
