/** The workspace in `localStorage`, with a version number. Data that cannot be read is replaced by the demo data. */
import { isDay } from '../domain/dates'
import { PRIORITIES, PROJECT_STATUSES, STATUSES, type Workspace } from '../domain/types'
import { seed } from './seed'

export const STORAGE_KEY = 'project-tasks'
export const STORAGE_VERSION = 1

export type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

type Row = Record<string, unknown>
const rows = (value: unknown, ok: (row: Row) => boolean) =>
  Array.isArray(value) && value.every((row) => typeof row === 'object' && row !== null && ok(row as Row))
const texts = (row: Row, ...keys: string[]) => keys.every((key) => typeof row[key] === 'string')
const counts = (row: Row, ...keys: string[]) => keys.every((key) => Number.isInteger(row[key]))
const dayOrNull = (value: unknown) => value === null || isDay(value)

function isWorkspace(data: unknown): data is Workspace {
  const d = data as Workspace | undefined
  const has = (list: Array<{ id: string }>, id: unknown) => list.some((item) => item.id === id)
  return (
    !!d &&
    rows(d.members, (m) => texts(m, 'id', 'name', 'role')) &&
    rows(d.projects, (p) => texts(p, 'id', 'key', 'name', 'description') && has(d.members, p.leadId) && PROJECT_STATUSES.includes(p.status as never) && isDay(p.start) && isDay(p.due) && counts(p, 'next', 'revision')) &&
    rows(d.tasks, (t) =>
      texts(t, 'id', 'title', 'description') && has(d.projects, t.projectId) && (t.assigneeId === null || has(d.members, t.assigneeId)) &&
      PRIORITIES.includes(t.priority as never) && STATUSES.includes(t.status as never) && dayOrNull(t.due) && isDay(t.created) && dayOrNull(t.completed) && counts(t, 'number', 'revision')) &&
    rows(d.activity, (a) => texts(a, 'id', 'at', 'text') && (a.taskId === null || typeof a.taskId === 'string') && !Number.isNaN(Date.parse(a.at as string)))
  )
}

export function save(storage: StorageLike, workspace: Workspace) {
  storage.setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, ...workspace }))
}

/** `recovered` is true when something was stored and had to be thrown away. */
export function load(storage: StorageLike): { workspace: Workspace; recovered: boolean } {
  const text = storage.getItem(STORAGE_KEY)
  if (text !== null) {
    try {
      const data = JSON.parse(text) as { version?: unknown }
      if (data.version === STORAGE_VERSION && isWorkspace(data)) {
        const { members, projects, tasks, activity } = data
        return { workspace: { members, projects, tasks, activity }, recovered: false }
      }
    } catch {
      // Not JSON: handled like any other damage.
    }
  }
  const workspace = seed()
  save(storage, workspace)
  return { workspace, recovered: text !== null }
}
