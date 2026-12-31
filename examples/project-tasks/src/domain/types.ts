import type { Day } from './dates'

export const STATUSES = ['todo', 'progress', 'review', 'done'] as const
export type Status = (typeof STATUSES)[number]
export const STATUS_LABELS: Record<Status, string> = { todo: 'To do', progress: 'In progress', review: 'In review', done: 'Done' }

/** From the most to the least urgent. */
export const PRIORITIES = ['urgent', 'high', 'normal', 'low'] as const
export type Priority = (typeof PRIORITIES)[number]
export const PRIORITY_LABELS: Record<Priority, string> = { urgent: 'Urgent', high: 'High', normal: 'Normal', low: 'Low' }

export const PROJECT_STATUSES = ['planned', 'active', 'hold', 'completed'] as const
export type ProjectStatus = (typeof PROJECT_STATUSES)[number]
export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = { planned: 'Planned', active: 'Active', hold: 'On hold', completed: 'Completed' }

/** The team is fixed: this application has no accounts. */
export interface Member {
  id: string
  name: string
  role: string
}

export interface Project {
  id: string
  /** Two to five capital letters. With the number of a task it makes the reference, such as `WEB-12`. */
  key: string
  name: string
  description: string
  leadId: string
  status: ProjectStatus
  start: Day
  due: Day
  /** The number of the next task. It only grows, so the reference of a deleted task is not used again. */
  next: number
  /** Counts the changes. A save that started from an older one is refused. */
  revision: number
}
export type ProjectInput = Pick<Project, 'key' | 'name' | 'description' | 'leadId' | 'status' | 'start' | 'due'>

export interface Task {
  id: string
  projectId: string
  number: number
  title: string
  description: string
  assigneeId: string | null
  priority: Priority
  status: Status
  due: Day | null
  created: Day
  /** The day it was done; `null` while it is open. */
  completed: Day | null
  revision: number
}
export type TaskInput = Pick<Task, 'projectId' | 'title' | 'description' | 'assigneeId' | 'priority' | 'status' | 'due'>

export interface Activity {
  id: string
  /** An instant, as ISO text. */
  at: string
  text: string
  taskId: string | null
}

export interface Workspace {
  members: Member[]
  projects: Project[]
  tasks: Task[]
  activity: Activity[]
}
