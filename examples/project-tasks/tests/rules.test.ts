import { describe, expect, it } from 'vitest'
import { addDays, dateOf, dayFromNumbers, dayOf, daysBetween, formatDay, isDay } from '../src/domain/dates'
import {
  closedRefusal, compareTasks, daysLate, dueWarning, isDueThisWeek, isLate, progress, projectConflicts, projectRefusals, reference, suggestKey, taskRefusals, withStatus,
  type Sort, type Sortable,
} from '../src/domain/rules'
import type { Project, ProjectInput, Task, TaskInput } from '../src/domain/types'

const TODAY = '2026-12-31'
const task = (over: Partial<Task> = {}): Task => ({
  id: 't1', projectId: 'p1', number: 1, title: 'A task', description: '', assigneeId: null, priority: 'normal', status: 'todo', due: null,
  created: '2026-12-01', completed: null, revision: 1, ...over,
})
const project = (over: Partial<Project> = {}): Project => ({
  id: 'p1', key: 'WEB', name: 'Website', description: '', leadId: 'm1', status: 'active', start: '2026-12-01', due: '2027-01-31', next: 1, revision: 1, ...over,
})

describe('dates', () => {
  it('counts calendar days over the end of a year, a leap day and a change of the clocks', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(daysBetween('2026-03-01', '2026-04-01')).toBe(31)
  })
  it('refuses a day that does not exist', () => {
    expect(isDay('2026-02-29')).toBe(false)
    expect(isDay('2026-2-9')).toBe(false)
    expect(isDay(null)).toBe(false)
  })
  it('goes to the Date of the picker and back without losing a day', () => {
    for (const day of ['2026-01-01', '2026-03-29', '2026-10-25', '2026-12-31']) expect(dayOf(dateOf(day))).toBe(day)
  })
  it('reads day, month, year in numbers, and writes one format', () => {
    expect(dayFromNumbers('5/1/2027')).toBe('2027-01-05')
    expect(dayFromNumbers('05.01.27')).toBe('2027-01-05')
    expect(dayFromNumbers('31/02/2027')).toBeNull()
    expect(formatDay('2027-01-05')).toBe('5 Jan 2027')
  })
})

describe('late and due', () => {
  it('is late from the day after the due date, and only while it is open', () => {
    expect(daysLate(task({ due: TODAY }), TODAY)).toBe(0)
    expect(daysLate(task({ due: '2026-12-30' }), TODAY)).toBe(1)
    expect(isLate(task({ due: '2026-12-30', status: 'review' }), TODAY)).toBe(true)
    expect(isLate(task({ due: '2026-12-30', status: 'done' }), TODAY)).toBe(false)
    expect(isLate(task(), TODAY)).toBe(false)
  })
  it('counts today and the six days after it as this week', () => {
    expect(isDueThisWeek(task({ due: TODAY }), TODAY)).toBe(true)
    expect(isDueThisWeek(task({ due: '2027-01-06' }), TODAY)).toBe(true)
    expect(isDueThisWeek(task({ due: '2027-01-07' }), TODAY)).toBe(false)
    expect(isDueThisWeek(task({ due: '2026-12-30' }), TODAY)).toBe(false)
    expect(isDueThisWeek(task({ due: TODAY, status: 'done' }), TODAY)).toBe(false)
  })
  it('warns, and does not refuse, when a task ends after its project', () => {
    expect(dueWarning('2027-02-01', project())).toBe(true)
    expect(dueWarning('2027-01-31', project())).toBe(false)
    expect(dueWarning(null, project())).toBe(false)
    expect(dueWarning('2027-02-01', undefined)).toBe(false)
  })
})

describe('status', () => {
  it('sets the day of completion, keeps it on a second save and drops it when the task is opened again', () => {
    const done = withStatus(task(), 'done', '2026-12-20')
    expect(done.completed).toBe('2026-12-20')
    expect(withStatus(done, 'done', TODAY).completed).toBe('2026-12-20')
    expect(withStatus(done, 'progress', TODAY).completed).toBeNull()
  })
  it('closes a completed project only', () => {
    expect(closedRefusal(project({ status: 'completed' }))).toContain('Reopen the project first')
    for (const status of ['planned', 'active', 'hold'] as const) expect(closedRefusal(project({ status }))).toBeNull()
  })
  it('says 100 percent only when nothing is open', () => {
    expect(progress(0, 0)).toBe(0)
    expect(progress(199, 200)).toBe(99)
    expect(progress(3, 3)).toBe(100)
  })
})

describe('the values of a task', () => {
  const input = (over: Partial<TaskInput> = {}): TaskInput => ({ projectId: 'p1', title: 'Write', description: '', assigneeId: null, priority: 'normal', status: 'todo', due: null, ...over })
  it('needs a title and a project; a date and a person can wait', () => {
    expect(taskRefusals(input())).toEqual({})
    expect(Object.keys(taskRefusals(input({ title: '   ', projectId: '' })))).toEqual(['title', 'projectId'])
    expect(taskRefusals(input({ title: 'x'.repeat(121) })).title).toBe('Use at most 120 characters')
    expect(taskRefusals(input({ title: ` ${'x'.repeat(120)} ` }))).toEqual({})
  })
  it('refuses what is no status, priority or date', () => {
    expect(Object.keys(taskRefusals(input({ status: 'later' as never, priority: '' as never, due: '2026-02-30' })))).toEqual(['status', 'priority', 'due'])
  })
})

describe('the values of a project', () => {
  const input = (over: Partial<ProjectInput> = {}): ProjectInput => ({ key: 'NEW', name: 'New', description: '', leadId: 'm1', status: 'active', start: TODAY, due: TODAY, ...over })
  it('starts before it ends', () => {
    expect(projectRefusals(input())).toEqual({})
    expect(projectRefusals(input({ due: '2026-12-30' })).due).toBe('The due date is before the start')
  })
  it('has a key of 2 to 5 letters, in any case', () => {
    expect(projectRefusals(input({ key: ' web ' }))).toEqual({})
    for (const key of ['', 'W', 'TOOLONG', 'W1', 'ĐT']) expect(projectRefusals(input({ key })).key).toBeDefined()
  })
  it('has a key that no other project has, and keeps it once a task was numbered', () => {
    const others = [project({ id: 'p2', key: 'APP', name: 'App' })]
    expect(projectConflicts(null, input({ key: 'app' }), others, []).key).toBe('“App” already uses APP')
    expect(projectConflicts(project({ next: 1 }), input({ key: 'NEW' }), others, [])).toEqual({})
    expect(projectConflicts(project({ next: 2 }), input({ key: 'NEW' }), others, []).key).toContain('The key stays')
    expect(projectConflicts(project({ next: 2 }), input({ key: 'web' }), others, [])).toEqual({})
  })
  it('is completed only when no task is open', () => {
    const tasks = [task(), task({ id: 't2', status: 'done' }), task({ id: 't3', projectId: 'p2' })]
    expect(projectConflicts(project(), input({ key: 'WEB', status: 'completed' }), [], tasks).status).toBe('1 task is still open. Finish or delete it first.')
    expect(projectConflicts(project(), input({ key: 'WEB', status: 'completed' }), [], tasks.slice(1))).toEqual({})
  })
  it('gets a key from its name', () => {
    expect(suggestKey('Website renewal')).toBe('WR')
    expect(suggestKey('Đổi văn phòng')).toBe('DVP')
    expect(suggestKey('Website')).toBe('WEB')
    expect(suggestKey('One two three four five six')).toBe('OTTFF')
    expect(suggestKey('7')).toBe('')
  })
  it('gives its tasks a reference', () => expect(reference(project(), task({ number: 12 }))).toBe('WEB-12'))
})

describe('the order of tasks', () => {
  const rows: Sortable[] = [
    { id: 'a', title: 'Beta', status: 'review', priority: 'low', due: null, assignee: 'Zoe' },
    { id: 'b', title: 'alpha', status: 'todo', priority: 'urgent', due: '2027-01-02', assignee: null },
    { id: 'c', title: 'Gamma', status: 'progress', priority: 'normal', due: '2027-01-01', assignee: 'Ana' },
    { id: 'd', title: 'Delta', status: 'done', priority: 'high', due: '2027-01-02', assignee: 'Ana' },
  ]
  const order = (sort: Sort) => [...rows].sort(compareTasks(sort)).map((r) => r.id).join('')
  it('puts the earliest and the most urgent first, and an empty value last in both directions', () => {
    expect(order('due')).toBe('cbda')
    expect(order('-due')).toBe('bdca')
    expect(order('priority')).toBe('bdca')
    expect(order('-priority')).toBe('acdb')
    expect(order('assignee')).toBe('cdab')
    expect(order('-assignee')).toBe('acdb')
    expect(order('status')).toBe('bcad')
    expect(order('title')).toBe('badc')
  })
})
