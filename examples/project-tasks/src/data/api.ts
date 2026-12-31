/**
 * A fake server: it answers after a delay, can fail on request, enforces the rules and keeps the data in the browser.
 * `?simulate=fail-read|fail-write|slow` starts in a mode.
 */
import { now, today } from '../domain/dates'
import {
  closedRefusal, compareTasks, daysLate, isDueThisWeek, isLate, isOpen, normalizeKey, progress, projectConflicts, projectRefusals, reference, taskRefusals, withStatus,
  type Refusals, type Sort,
} from '../domain/rules'
import {
  PROJECT_STATUSES, STATUSES, STATUS_LABELS,
  type Member, type Project, type ProjectInput, type ProjectStatus, type Status, type Task, type TaskInput, type Workspace,
} from '../domain/types'
import { ME, seed } from './seed'
import { load, save, type StorageLike } from './store'

export const SIMULATE_LABELS = { normal: 'Server: normal', slow: 'Server: slow', 'fail-read': 'Server: loading fails', 'fail-write': 'Server: saving fails' } as const
export type SimulateMode = keyof typeof SIMULATE_LABELS

export class ServerError extends Error {}
/** The record changed since the person opened it. */
export class StaleError extends ServerError {}
/** Values the server refuses, per field. */
export class FieldError extends Error {
  constructor(readonly fields: Record<string, string>) {
    super('Refused')
  }
}

export const PAGE_SIZE = 10
/** A column of the board shows this many cards; the list has the rest. */
export const COLUMN_SIZE = 10

export interface TaskRow extends Task {
  ref: string
  project: string
  assignee: string | null
  daysLate: number
  /** The project is completed: the status cannot change. */
  closed: boolean
}
export interface ProjectRow extends Project { lead: string; total: number; done: number; percent: number; late: number; people: string[] }
export interface Page<T> { rows: T[]; total: number; /** Without search and filters. */ all: number }

export type DueFilter = '' | 'late' | 'today' | 'week' | 'none'
export interface TaskFilter { q: string; project: string; assignee: string; priority: string; due: string }
export interface TaskQuery extends TaskFilter { /** Empty is every open task. */ status: string; sort: Sort; page: number }
export type BoardColumn = { status: Status; rows: TaskRow[]; total: number }
export type ProjectSort = 'name' | '-name' | 'due' | '-due' | 'progress' | '-progress'

/** Accents, typographic apostrophes and case do not count in a search. `đ` is a letter of its own, which no normalization takes apart. */
const fold = (text: string) => text.normalize('NFKD').replace(/\p{M}/gu, '').replace(/[đĐ]/g, 'd').replace(/[‘’]/g, "'").toLowerCase()
/** Every word has to be somewhere. */
const has = (needle: string, ...haystack: string[]) => {
  const text = fold(haystack.join(' '))
  return fold(needle).split(/\s+/).every((word) => text.includes(word))
}

export function createApi(storage: StorageLike, options: { delay?: number; mode?: SimulateMode } = {}) {
  let workspace: Workspace
  let recovered = false
  /** False when the browser refuses storage: the data then lives only in this page. */
  let persistent = true
  try {
    ;({ workspace, recovered } = load(storage))
  } catch {
    persistent = false
    workspace = seed()
  }
  /** Another tab may have written since: every request starts from what is stored. */
  const refresh = () => void (persistent && ({ workspace } = load(storage)))
  const keep = (next: Workspace) => {
    try {
      if (persistent) save(storage, next)
    } catch {
      throw new ServerError('The server could not save. Try again.')
    }
    workspace = next
  }
  let mode: SimulateMode = options.mode ?? 'normal'
  const delay = options.delay ?? 250
  const calls: string[] = []
  const slowNext = new Map<string, number>()

  const wait = (name: string) => {
    calls.push(name)
    const extra = slowNext.get(name)
    slowNext.delete(name)
    return new Promise((resolve) => setTimeout(resolve, extra ?? (mode === 'slow' ? 1500 : delay)))
  }
  async function read<T>(name: string, get: (data: Workspace) => T): Promise<T> {
    await wait(name)
    if (mode === 'fail-read') throw new ServerError('The server did not answer')
    refresh()
    // A copy, as from a real server: the screen cannot change the stored data.
    return structuredClone(get(workspace))
  }
  async function write<T>(name: string, change: (draft: Workspace) => T): Promise<T> {
    await wait(name)
    if (mode === 'fail-write') throw new ServerError('The server could not save. Try again.')
    refresh()
    const draft = structuredClone(workspace)
    const result = change(draft)
    keep(draft)
    return structuredClone(result)
  }

  const find = <T extends { id: string }>(list: T[], id: string, what: string) => {
    const found = list.find((item) => item.id === id)
    if (!found) throw new ServerError(`This ${what} no longer exists`)
    return found
  }
  const refuse = (fields: Refusals<TaskInput> | Refusals<ProjectInput>) => {
    if (Object.keys(fields).length) throw new FieldError(fields as Record<string, string>)
  }
  const nameOf = (data: Workspace, id: string) => data.members.find((m) => m.id === id)!.name
  const note = (data: Workspace, text: string, taskId: string | null = null) => {
    const serial = Math.max(0, ...data.activity.map((a) => Number(a.id.slice(1)) || 0)) + 1
    data.activity = [{ id: `a${serial}`, at: now().toISOString(), text: `${nameOf(data, ME)} ${text}`, taskId }, ...data.activity].slice(0, 200)
  }
  /** An id is not used again: an old link to a deleted record must not open another one. */
  const newId = (prefix: string) => `${prefix}${crypto.randomUUID().slice(0, 8)}`

  const taskRow = (data: Workspace, task: Task): TaskRow => {
    const project = data.projects.find((p) => p.id === task.projectId)!
    return {
      ...task,
      ref: reference(project, task),
      project: project.name,
      assignee: task.assigneeId && nameOf(data, task.assigneeId),
      daysLate: daysLate(task, today()),
      closed: project.status === 'completed',
    }
  }
  const projectRow = (data: Workspace, project: Project): ProjectRow => {
    const tasks = data.tasks.filter((t) => t.projectId === project.id)
    const done = tasks.filter((t) => !isOpen(t)).length
    // Who has open work in it, the lead first.
    const people = new Set([project.leadId, ...tasks.filter((t) => isOpen(t) && t.assigneeId).map((t) => t.assigneeId!)])
    return {
      ...project,
      lead: nameOf(data, project.leadId),
      total: tasks.length,
      done,
      percent: progress(done, tasks.length),
      late: tasks.filter((t) => isLate(t, today())).length,
      people: [...people].map((id) => nameOf(data, id)),
    }
  }
  const matching = (data: Workspace, query: TaskFilter) =>
    data.tasks
      .filter((t) => !query.project || t.projectId === query.project)
      .filter((t) => !query.assignee || (query.assignee === 'none' ? t.assigneeId === null : t.assigneeId === query.assignee))
      .filter((t) => !query.priority || t.priority === query.priority)
      .filter((t) =>
        query.due === 'late' ? isLate(t, today())
        : query.due === 'today' ? isOpen(t) && t.due === today()
        : query.due === 'week' ? isDueThisWeek(t, today())
        : query.due === 'none' ? t.due === null
        : true)
      .map((t) => taskRow(data, t))
      .filter((t) => has(query.q, t.ref, t.title, t.project, t.assignee ?? ''))
  const tasksIn = (data: Workspace, project: string) => data.tasks.filter((t) => !project || t.projectId === project).length

  return {
    calls,
    get mode() {
      return mode
    },
    setMode: (next: SimulateMode) => void (mode = next),
    /** Makes the next request of one kind slow, to test answers that arrive out of order. */
    delayNext: (name: string, ms: number) => void slowNext.set(name, ms),
    /** True once, when the stored data was damaged and replaced. */
    takeRecovered: () => {
      const was = recovered
      recovered = false
      return was
    },
    get persistent() {
      return persistent
    },
    reset: () => keep(seed()),
    empty: () => keep({ members: workspace.members, projects: [], tasks: [], activity: [] }),

    /** What the filters and the forms choose from. */
    choices: () =>
      read('choices', (data) => ({
        members: data.members,
        projects: data.projects.map(({ id, key, name, status, due }) => ({ id, key, name, status, due })).sort((a, b) => a.name.localeCompare(b.name)),
      })),

    overview: () =>
      read('overview', (data) => {
        const open = data.tasks.filter(isOpen)
        const rows = open.map((t) => taskRow(data, t)).sort(compareTasks('due'))
        return {
          open: open.length,
          late: rows.filter((t) => t.daysLate > 0).length,
          week: rows.filter((t) => isDueThisWeek(t, today())).length,
          review: open.filter((t) => t.status === 'review').length,
          unassigned: open.filter((t) => t.assigneeId === null).length,
          attention: rows.filter((t) => t.daysLate > 0 || isDueThisWeek(t, today())),
          projects: data.projects.filter((p) => p.status === 'active').map((p) => projectRow(data, p)).sort((a, b) => a.due.localeCompare(b.due)),
          load: data.members.map((member: Member) => {
            const own = open.filter((t) => t.assigneeId === member.id)
            return { ...member, open: own.length, late: own.filter((t) => isLate(t, today())).length }
          }),
          activity: data.activity.slice(0, 6),
        }
      }),

    tasks: (query: TaskQuery) =>
      read('tasks', (data) => {
        const found = matching(data, query)
          .filter((t) => (query.status === 'all' ? true : query.status ? t.status === query.status : isOpen(t)))
          .sort(compareTasks(query.sort))
        return { rows: found.slice((query.page - 1) * PAGE_SIZE, query.page * PAGE_SIZE), total: found.length, all: tasksIn(data, query.project) }
      }),

    board: (query: TaskFilter) =>
      read('board', (data) => {
        const found = matching(data, query)
        const columns: BoardColumn[] = STATUSES.map((status) => {
          const rows = found.filter((t) => t.status === status)
          // What was finished last is of interest, not what was due first.
          rows.sort(status === 'done' ? (a, b) => b.completed!.localeCompare(a.completed!) || a.id.localeCompare(b.id) : compareTasks('due'))
          return { status, rows: rows.slice(0, COLUMN_SIZE), total: rows.length }
        })
        return { columns, total: found.length, all: tasksIn(data, query.project) }
      }),

    /** One task with what happened to it, or `null`. */
    task: (id: string) =>
      read('task', (data) => {
        const task = data.tasks.find((t) => t.id === id)
        return task ? { task: taskRow(data, task), activity: data.activity.filter((a) => a.taskId === id) } : null
      }),

    /** `revision` is the one the person started from; a new task has none. */
    saveTask: (id: string | null, input: TaskInput, revision = 0) =>
      write('saveTask', (data) => {
        const old = id === null ? null : find(data.tasks, id, 'task')
        if (old && old.revision !== revision) throw new StaleError('This task was changed since you opened it.')
        const values = { ...input, title: input.title.trim(), description: input.description.trim(), projectId: old?.projectId ?? input.projectId }
        const fields = taskRefusals(values)
        const project = data.projects.find((p) => p.id === values.projectId)
        if (!project) fields.projectId ??= 'This project no longer exists'
        if (values.assigneeId !== null && !data.members.some((m) => m.id === values.assigneeId)) fields.assigneeId = 'Choose a person of the team'
        const closed = project && (!old || (!isOpen(old) && isOpen(values))) ? closedRefusal(project) : null
        if (closed) fields[old ? 'status' : 'projectId'] = closed
        refuse(fields)
        const blank: Task = { ...values, id: newId('t'), number: 0, created: today(), completed: null, revision: 0 }
        const next = withStatus({ ...(old ?? blank), ...values, revision: (old?.revision ?? 0) + 1 }, values.status, today())
        if (old) Object.assign(old, next)
        else data.tasks.push(Object.assign(next, { number: project!.next++ }))
        note(data, `${old ? 'edited' : 'added'}: ${reference(project!, next)} ${next.title}`, next.id)
        return taskRow(data, next)
      }),

    /** Tells the status before, so that the move can be undone. The same status again changes nothing. */
    moveTask: (id: string, status: Status) =>
      write('moveTask', (data) => {
        const task = find(data.tasks, id, 'task')
        const before = task.status
        if (before === status) return { task: taskRow(data, task), before }
        const project = find(data.projects, task.projectId, 'project')
        const closed = closedRefusal(project)
        if (closed) throw new ServerError(closed)
        Object.assign(task, withStatus(task, status, today()), { revision: task.revision + 1 })
        note(data, `moved to ${STATUS_LABELS[status]}: ${reference(project, task)} ${task.title}`, id)
        return { task: taskRow(data, task), before }
      }),

    removeTask: (id: string) =>
      write('removeTask', (data) => {
        const task = find(data.tasks, id, 'task')
        const project = find(data.projects, task.projectId, 'project')
        data.tasks = data.tasks.filter((t) => t.id !== id)
        note(data, `deleted: ${reference(project, task)} ${task.title}`)
      }),

    projects: (query: { q: string; status: string; sort: ProjectSort; page: number }) =>
      read('projects', (data): Page<ProjectRow> => {
        const down = query.sort.startsWith('-') ? -1 : 1
        const field = query.sort.replace('-', '')
        const order = (a: ProjectRow, b: ProjectRow) => (field === 'due' ? a.due.localeCompare(b.due) : field === 'progress' ? a.percent - b.percent : a.name.localeCompare(b.name))
        const found = data.projects
          .filter((p) => (query.status === 'all' ? true : query.status ? p.status === query.status : p.status !== 'completed'))
          .map((p) => projectRow(data, p))
          .filter((p) => has(query.q, p.key, p.name, p.lead))
          .sort((a, b) => order(a, b) * down || a.name.localeCompare(b.name))
        return { rows: found.slice((query.page - 1) * PAGE_SIZE, query.page * PAGE_SIZE), total: found.length, all: data.projects.length }
      }),

    project: (id: string) =>
      read('project', (data) => {
        const project = data.projects.find((p) => p.id === id)
        return project ? projectRow(data, project) : null
      }),

    saveProject: (id: string | null, input: ProjectInput, revision = 0) =>
      write('saveProject', (data) => {
        const old = id === null ? null : find(data.projects, id, 'project')
        if (old && old.revision !== revision) throw new StaleError('This project was changed since you opened it.')
        const values = { ...input, name: input.name.trim(), description: input.description.trim(), key: normalizeKey(input.key) }
        const fields = { ...projectConflicts(old, values, data.projects, data.tasks), ...projectRefusals(values) }
        if (!PROJECT_STATUSES.includes(values.status as ProjectStatus)) fields.status = 'Choose a status'
        refuse(fields)
        const project: Project = { ...(old ?? { id: newId('p'), next: 1 }), ...values, revision: (old?.revision ?? 0) + 1 }
        if (old) Object.assign(old, project)
        else data.projects.push(project)
        note(data, `${old ? 'edited' : 'added'} the project ${project.name}`)
        return projectRow(data, project)
      }),

    /** The tasks go with it. `tasks` is the number the person was told: more of them since then stops it. */
    removeProject: (id: string, tasks: number) =>
      write('removeProject', (data) => {
        const project = find(data.projects, id, 'project')
        const own = data.tasks.filter((t) => t.projectId === id).length
        if (own !== tasks) throw new StaleError(`The project now has ${own} ${own === 1 ? 'task' : 'tasks'}. Check it before you delete it.`)
        data.tasks = data.tasks.filter((t) => t.projectId !== id)
        data.projects = data.projects.filter((p) => p.id !== id)
        note(data, `deleted the project ${project.name}`)
      }),
  }
}
export type Api = ReturnType<typeof createApi>
