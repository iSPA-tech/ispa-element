import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { COLUMN_SIZE, createApi, FieldError, ServerError, StaleError, type TaskQuery } from '../src/data/api'
import { seed } from '../src/data/seed'
import { load, STORAGE_KEY, STORAGE_VERSION } from '../src/data/store'
import { addDays, setClock, today } from '../src/domain/dates'
import { isOpen, KEY_PATTERN, projectConflicts, projectRefusals, taskRefusals } from '../src/domain/rules'
import type { TaskInput } from '../src/domain/types'

beforeEach(() => setClock(() => new Date(2026, 5, 15, 10)))
afterEach(() => setClock())

function fresh(first?: string) {
  let value: string | null = first ?? null
  const storage = { getItem: () => value, setItem: (_key: string, next: string) => void (value = next) }
  return { storage, api: createApi(storage, { delay: 0 }), stored: () => load(storage).workspace }
}
const query = (over: Partial<TaskQuery> = {}): TaskQuery => ({ q: '', project: '', assignee: '', priority: '', due: '', status: '', sort: 'due', page: 1, ...over })
const input = (over: Partial<TaskInput> = {}): TaskInput => ({ projectId: 'p1', title: 'New work', description: '', assigneeId: 'm2', priority: 'normal', status: 'todo', due: null, ...over })
const caught = (promise: Promise<unknown>) => promise.then(() => undefined, (error: unknown) => error)

describe('the demo data', () => {
  it('is the same on the same day and keeps every rule', () => {
    expect(seed()).toEqual(seed())
    const { projects, tasks, activity } = seed()
    for (const p of projects) {
      expect(p.key).toMatch(KEY_PATTERN)
      expect({ ...projectRefusals(p), ...projectConflicts(p, p, projects, tasks) }, p.name).toEqual({})
      expect(tasks.filter((t) => t.projectId === p.id).map((t) => t.number)).toEqual(Array.from({ length: p.next - 1 }, (_, i) => i + 1))
    }
    for (const t of tasks) {
      expect(taskRefusals(t), t.title).toEqual({})
      expect(t.completed === null, t.title).toBe(isOpen(t))
      expect(t.created < today() && (t.completed === null || (t.completed > t.created && t.completed <= today())), t.title).toBe(true)
    }
    expect(activity.map((a) => a.at)).toEqual(activity.map((a) => a.at).sort().reverse())
  })
  it('replaces data that cannot be read, once, and says so', () => {
    const bad = [
      'nonsense',
      JSON.stringify({ version: STORAGE_VERSION + 1, ...seed() }),
      JSON.stringify({ version: STORAGE_VERSION, ...seed(), tasks: [{ id: 't1' }] }),
      JSON.stringify({ version: STORAGE_VERSION, ...seed(), projects: [] }),
    ]
    for (const text of bad) {
      const { api, stored } = fresh(text)
      expect(api.takeRecovered()).toBe(true)
      expect(api.takeRecovered()).toBe(false)
      expect(stored()).toEqual(seed())
    }
    expect(fresh().api.takeRecovered()).toBe(false)
  })
  it('works in memory when storage is refused', async () => {
    const refuse = () => {
      throw new Error('blocked')
    }
    const api = createApi({ getItem: refuse, setItem: refuse }, { delay: 0 })
    expect(api.persistent).toBe(false)
    await api.moveTask('t4', 'done')
    expect((await api.task('t4'))!.task.status).toBe('done')
  })
})

describe('the list of tasks', () => {
  it('shows open tasks unless another status is asked', async () => {
    const { api, stored } = fresh()
    const open = stored().tasks.filter(isOpen).length
    expect((await api.tasks(query())).total).toBe(open)
    expect((await api.tasks(query({ status: 'all' }))).total).toBe(stored().tasks.length)
    expect((await api.tasks(query({ status: 'done' }))).total).toBe(stored().tasks.length - open)
  })
  it('searches the reference, the title, the project and the person, without accents, every word', async () => {
    const { api } = fresh()
    const titles = async (q: string) => (await api.tasks(query({ q, status: 'all' }))).rows.map((t) => t.ref)
    expect(await titles('web-4')).toEqual(['WEB-4'])
    expect(await titles('tim kiem khong dau')).toEqual(['VN-5'])
    expect(await titles('ines prices')).toEqual(['WEB-5'])
    expect(await titles('zzz')).toEqual([])
  })
  it('combines filters', async () => {
    const { api } = fresh()
    const late = await api.tasks(query({ due: 'late' }))
    expect(late.rows.map((t) => [t.ref, t.daysLate])).toEqual([['WEB-4', 3], ['APP-4', 2], ['WEB-5', 1]])
    expect((await api.tasks(query({ due: 'late', project: 'p1', assignee: 'm2' }))).rows.map((t) => t.ref)).toEqual(['WEB-4'])
    expect((await api.tasks(query({ assignee: 'none' }))).rows.every((t) => t.assignee === null)).toBe(true)
    expect((await api.tasks(query({ due: 'today' }))).rows.map((t) => t.ref)).toEqual(['APP-3'])
  })
  it('cuts pages without losing or repeating a task', async () => {
    const { api } = fresh()
    const first = await api.tasks(query())
    const seen = []
    for (let page = 1; page <= Math.ceil(first.total / 10); page++) seen.push(...(await api.tasks(query({ page }))).rows.map((t) => t.id))
    expect(new Set(seen).size).toBe(first.total)
    expect(seen).toHaveLength(first.total)
  })
})

describe('the board', () => {
  it('has every task in the column of its status, done ones newest first, and says how many there are', async () => {
    const { api } = fresh()
    for (let i = 0; i < 14; i++) await api.saveTask(null, input({ title: `Extra ${i}`, status: 'done' }))
    const { columns, total } = await api.board(query())
    expect(columns.map((c) => c.status)).toEqual(['todo', 'progress', 'review', 'done'])
    expect(columns.reduce((sum, c) => sum + c.total, 0)).toBe(total)
    const done = columns[3]!
    expect(done.rows).toHaveLength(COLUMN_SIZE)
    expect(done.total).toBeGreaterThan(COLUMN_SIZE)
    expect(done.rows[0]!.completed).toBe(today())
  })
})

describe('saving a task', () => {
  it('numbers a new task in its project and never uses a number again', async () => {
    const { api } = fresh()
    const first = await api.saveTask(null, input())
    expect(first).toMatchObject({ ref: 'WEB-11', created: '2026-06-15', completed: null, revision: 1 })
    await api.removeTask(first.id)
    expect((await api.saveTask(null, input())).ref).toBe('WEB-12')
  })
  it('refuses wrong values per field and changes nothing', async () => {
    const { api, stored } = fresh()
    const before = stored()
    const error = (await caught(api.saveTask(null, input({ title: ' ', projectId: 'gone', assigneeId: 'nobody' })))) as FieldError
    expect(error).toBeInstanceOf(FieldError)
    expect(Object.keys(error.fields).sort()).toEqual(['assigneeId', 'projectId', 'title'])
    expect(stored()).toEqual(before)
  })
  it('refuses a save that started from an older version', async () => {
    const { api, stored } = fresh()
    await api.saveTask('t4', input({ title: 'Mine' }), 1)
    expect(await caught(api.saveTask('t4', input({ title: 'Theirs' }), 1))).toBeInstanceOf(StaleError)
    expect(stored().tasks.find((t) => t.id === 't4')!.title).toBe('Mine')
    await expect(api.saveTask('t4', input({ title: 'Theirs' }), 2)).resolves.toMatchObject({ title: 'Theirs' })
  })
  it('keeps the project of a task, and with it the reference', async () => {
    const { api } = fresh()
    expect((await api.saveTask('t4', input({ projectId: 'p2' }), 1)).ref).toBe('WEB-4')
  })
  it('adds nothing to a completed project and opens none of its tasks, but lets a done task be corrected', async () => {
    const { api, stored } = fresh()
    const done = stored().tasks.find((t) => t.projectId === 'p7')!
    expect(((await caught(api.saveTask(null, input({ projectId: 'p7' })))) as FieldError).fields.projectId).toContain('completed')
    expect(((await caught(api.saveTask(done.id, input({ status: 'todo' }), 1))) as FieldError).fields.status).toContain('completed')
    await expect(api.moveTask(done.id, 'todo')).rejects.toBeInstanceOf(ServerError)
    await expect(api.saveTask(done.id, input({ title: 'Corrected', status: 'done' }), 1)).resolves.toMatchObject({ title: 'Corrected', completed: done.completed })
  })
})

describe('moving a task', () => {
  it('tells the status before, and the same status again changes nothing', async () => {
    const { api, storage } = fresh()
    expect(await api.moveTask('t4', 'done')).toMatchObject({ before: 'progress', task: { status: 'done', completed: today() } })
    const after = storage.getItem()
    expect(await api.moveTask('t4', 'done')).toMatchObject({ before: 'done' })
    expect(storage.getItem()).toBe(after)
    expect(await api.moveTask('t4', 'progress')).toMatchObject({ task: { completed: null } })
  })
  it('two tabs do not write over each other', async () => {
    const { api, storage, stored } = fresh()
    const other = createApi(storage, { delay: 0 })
    await api.moveTask('t4', 'done')
    await other.moveTask('t5', 'done')
    expect(stored().tasks.filter((t) => ['t4', 't5'].includes(t.id)).map((t) => t.status)).toEqual(['done', 'done'])
  })
  it('changes nothing when saving fails', async () => {
    const { api, storage } = fresh()
    const before = storage.getItem()
    api.setMode('fail-write')
    await expect(api.moveTask('t4', 'done')).rejects.toBeInstanceOf(ServerError)
    expect(storage.getItem()).toBe(before)
  })
})

describe('projects', () => {
  it('hides completed ones unless asked, and counts their work', async () => {
    const { api } = fresh()
    const rows = (await api.projects({ q: '', status: '', sort: 'due', page: 1 })).rows
    expect(rows.map((p) => p.key)).toEqual(['OPS', 'WEB', 'VN', 'APP', 'ES', 'DATA'])
    expect(rows.find((p) => p.key === 'WEB')).toMatchObject({ total: 10, done: 3, percent: 30, late: 2, lead: 'Mara Quillon' })
    expect((await api.projects({ q: '', status: 'completed', sort: 'name', page: 1 })).rows[0]).toMatchObject({ key: 'SEC', percent: 100 })
  })
  it('saves once per version, and refuses a key in use', async () => {
    const { api, stored } = fresh()
    const web = stored().projects[0]!
    await expect(api.saveProject('p1', { ...web, name: 'Site' }, 1)).resolves.toMatchObject({ name: 'Site', key: 'WEB', revision: 2 })
    expect(await caught(api.saveProject('p1', { ...web, name: 'Other' }, 1))).toBeInstanceOf(StaleError)
    expect(((await caught(api.saveProject(null, { ...web, key: 'app' }))) as FieldError).fields.key).toBe('“Field app 3.0” already uses APP')
    expect(((await caught(api.saveProject('p1', { ...web, status: 'completed' }, 2))) as FieldError).fields.status).toContain('7 tasks are still open')
  })
  it('goes with its tasks, unless there are more than the person was told', async () => {
    const { api, stored } = fresh()
    await expect(api.removeProject('p3', 6)).rejects.toBeInstanceOf(StaleError)
    await api.removeProject('p3', 7)
    expect(stored().tasks.some((t) => t.projectId === 'p3')).toBe(false)
    expect(stored().projects).toHaveLength(6)
    // The old history keeps its words, and the store still reads as sound.
    expect((await api.overview()).activity[0]!.text).toContain('deleted the project Move to the new office')
  })
})

it('the overview counts what its links show', async () => {
  const { api } = fresh()
  const o = await api.overview()
  expect(o.late).toBe((await api.tasks(query({ due: 'late' }))).total)
  expect(o.week).toBe((await api.tasks(query({ due: 'week' }))).total)
  expect(o.review).toBe((await api.tasks(query({ status: 'review' }))).total)
  expect(o.unassigned).toBe((await api.tasks(query({ assignee: 'none' }))).total)
  expect(o.attention).toHaveLength(o.late + o.week)
  for (const member of o.load) expect(member.open, member.name).toBe((await api.tasks(query({ assignee: member.id }))).total)
  setClock(() => new Date(2026, 5, 16, 10))
  expect((await api.overview()).late).toBeGreaterThan(o.late)
  expect(addDays('2026-06-15', 1)).toBe(today())
})
