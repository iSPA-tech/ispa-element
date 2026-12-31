/** The rules of the work as plain functions. The screens ask them, and the fake server enforces them. */
import { addDays, daysBetween, isDay, type Day } from './dates'
import { PRIORITIES, STATUSES, type Project, type ProjectInput, type Task, type TaskInput } from './types'

export const TITLE_MAX = 120
export const NAME_MAX = 80
export const TEXT_MAX = 2000
/** "This week" is today and the six days after it, so that Friday already shows Monday. */
export const WEEK_DAYS = 7

export const isOpen = (task: Pick<Task, 'status'>) => task.status !== 'done'
/** Due today is not late: a task is late from the next day on. A done task is never late. */
export const daysLate = (task: Pick<Task, 'status' | 'due'>, today: Day) => (isOpen(task) && task.due !== null && task.due < today ? daysBetween(task.due, today) : 0)
export const isLate = (task: Pick<Task, 'status' | 'due'>, today: Day) => daysLate(task, today) > 0
export const isDueThisWeek = (task: Pick<Task, 'status' | 'due'>, today: Day) =>
  isOpen(task) && task.due !== null && task.due >= today && task.due < addDays(today, WEEK_DAYS)

export const reference = (project: Pick<Project, 'key'>, task: Pick<Task, 'number'>) => `${project.key}-${task.number}`

/** The day of completion is set when a task becomes done and goes when it is opened again; saving a done task keeps it. */
export const withStatus = (task: Task, status: Task['status'], today: Day): Task => ({
  ...task,
  status,
  completed: status === 'done' ? (task.completed ?? today) : null,
})

/** A completed project is closed: no new task, and none of its tasks is opened again. */
export const closedRefusal = (project: Pick<Project, 'name' | 'status'>): string | null =>
  project.status === 'completed' ? `“${project.name}” is completed. Reopen the project first.` : null

export type Refusals<Input> = Partial<Record<keyof Input, string>>

/** What can be said about a task from its own values, before the server is asked. */
export function taskRefusals(input: TaskInput): Refusals<TaskInput> {
  const out: Refusals<TaskInput> = {}
  const title = input.title.trim()
  if (!title) out.title = 'Enter the title'
  else if (title.length > TITLE_MAX) out.title = `Use at most ${TITLE_MAX} characters`
  if (!input.projectId) out.projectId = 'Choose a project'
  if (!STATUSES.includes(input.status)) out.status = 'Choose a status'
  if (!PRIORITIES.includes(input.priority)) out.priority = 'Choose a priority'
  if (input.due !== null && !isDay(input.due)) out.due = 'Choose a date'
  if (input.description.length > TEXT_MAX) out.description = `Use at most ${TEXT_MAX} characters`
  return out
}

/** Work can end after its project; that is worth a word, not a refusal. */
export const dueWarning = (due: Day | null, project: Pick<Project, 'due'> | undefined) => Boolean(due && project && due > project.due)

export const KEY_PATTERN = /^[A-Z]{2,5}$/
export const normalizeKey = (key: string) => key.trim().toUpperCase()

/** Capital letters that a new project can have: the initials of its name, or the start of its only word. */
export function suggestKey(name: string): string {
  const words = name.normalize('NFKD').replace(/\p{M}/gu, '').replace(/[đĐ]/g, 'd').toUpperCase().split(/[^A-Z]+/).filter(Boolean)
  const key = words.length > 1 ? words.map((word) => word[0]).join('') : (words[0] ?? '').slice(0, 3)
  return key.length < 2 ? '' : key.slice(0, 5)
}

export function projectRefusals(input: ProjectInput): Refusals<ProjectInput> {
  const out: Refusals<ProjectInput> = {}
  const name = input.name.trim()
  if (!name) out.name = 'Enter the name'
  else if (name.length > NAME_MAX) out.name = `Use at most ${NAME_MAX} characters`
  if (!KEY_PATTERN.test(normalizeKey(input.key))) out.key = 'Use 2 to 5 letters, such as WEB'
  if (!input.leadId) out.leadId = 'Choose who leads it'
  if (!isDay(input.start)) out.start = 'Choose the start'
  if (!isDay(input.due)) out.due = 'Choose the due date'
  else if (isDay(input.start) && input.due < input.start) out.due = 'The due date is before the start'
  if (input.description.length > TEXT_MAX) out.description = `Use at most ${TEXT_MAX} characters`
  return out
}

/** What needs the other projects and the tasks: only the server can say it. `project` is `null` for a new one. */
export function projectConflicts(project: Project | null, input: ProjectInput, projects: Project[], tasks: Task[]): Refusals<ProjectInput> {
  const out: Refusals<ProjectInput> = {}
  const key = normalizeKey(input.key)
  const twin = projects.find((p) => p.key === key && p.id !== project?.id)
  if (twin) out.key = `“${twin.name}” already uses ${key}`
  else if (project && key !== project.key && project.next > 1) out.key = 'The key stays, because tasks already have it in their reference'
  if (input.status === 'completed') {
    const open = project ? tasks.filter((t) => t.projectId === project.id && isOpen(t)).length : 0
    if (open) out.status = `${open} ${open === 1 ? 'task is' : 'tasks are'} still open. Finish or delete ${open === 1 ? 'it' : 'them'} first.`
  }
  return out
}

/** Done tasks of all tasks, in whole percent. It says 100 only when nothing is open. */
export const progress = (done: number, total: number) => (total ? Math.floor((done / total) * 100) : 0)

export const SORT_FIELDS = ['title', 'status', 'priority', 'due', 'assignee'] as const
export type SortField = (typeof SORT_FIELDS)[number]
export type Sort = SortField | `-${SortField}`
export const SORTS: readonly Sort[] = SORT_FIELDS.flatMap((field) => [field, `-${field}`] as const)

export type Sortable = Pick<Task, 'id' | 'title' | 'status' | 'priority' | 'due'> & { assignee: string | null }
const by = <T>(list: readonly T[], value: T) => list.indexOf(value)

/**
 * Ascending is the order that work is done in: the earliest date and the most urgent first. A task without a date or without a
 * person comes last in both directions, because an empty value is neither early nor late. Equal ones go by date, priority and title.
 */
export function compareTasks(sort: Sort): (a: Sortable, b: Sortable) => number {
  const down = sort.startsWith('-')
  const field = (down ? sort.slice(1) : sort) as SortField
  const empty = (a: unknown, b: unknown) => Number(a === null) - Number(b === null)
  const orders: Record<SortField, (a: Sortable, b: Sortable) => number> = {
    title: (a, b) => a.title.localeCompare(b.title),
    status: (a, b) => by(STATUSES, a.status) - by(STATUSES, b.status),
    priority: (a, b) => by(PRIORITIES, a.priority) - by(PRIORITIES, b.priority),
    due: (a, b) => (a.due && b.due ? a.due.localeCompare(b.due) : 0),
    assignee: (a, b) => (a.assignee && b.assignee ? a.assignee.localeCompare(b.assignee) : 0),
  }
  return (a, b) =>
    (field === 'due' || field === 'assignee' ? empty(a[field], b[field]) : 0) ||
    orders[field](a, b) * (down ? -1 : 1) ||
    empty(a.due, b.due) || orders.due(a, b) || orders.priority(a, b) || orders.title(a, b) || a.id.localeCompare(b.id)
}
