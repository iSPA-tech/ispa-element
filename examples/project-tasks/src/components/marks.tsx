// Status, priority, due date and person as they look everywhere. Each says its meaning in words; the colour and the shape only help.
import { IAvatar, ITag } from '@ispa-tech/element-react'
import type { TaskRow } from '../data/api'
import { formatDay } from '../domain/dates'
import { PRIORITY_LABELS, PROJECT_STATUS_LABELS, STATUS_LABELS, type Priority, type ProjectStatus, type Status } from '../domain/types'
import { useToday } from '../use-today'

const STATUS_LOOK: Record<Status, { path: string; color: string }> = {
  todo: { path: 'M8 1.75a6.25 6.25 0 1 0 0 12.5 6.25 6.25 0 0 0 0-12.5Z', color: 'text-ink-faint' },
  progress: { path: 'M8 1.75a6.25 6.25 0 1 0 0 12.5 6.25 6.25 0 0 0 0-12.5ZM8 4.5v7a3.5 3.5 0 0 0 0-7Z', color: 'text-primary-ink' },
  review: { path: 'M8 1.75a6.25 6.25 0 1 0 0 12.5 6.25 6.25 0 0 0 0-12.5ZM5 8h.01M8 8h.01M11 8h.01', color: 'text-warning-ink' },
  done: { path: 'M8 1.75a6.25 6.25 0 1 0 0 12.5 6.25 6.25 0 0 0 0-12.5ZM5.25 8.25l1.9 1.9 3.6-4', color: 'text-success-ink' },
}
export const StatusIcon = ({ status }: { status: Status }) => (
  <svg viewBox="0 0 16 16" className={`size-4 shrink-0 ${STATUS_LOOK[status].color}`} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={STATUS_LOOK[status].path} />
  </svg>
)
export const StatusText = ({ status }: { status: Status }) => (
  <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
    <StatusIcon status={status} />
    {STATUS_LABELS[status]}
  </span>
)

const BARS: Record<Priority, number> = { urgent: 4, high: 3, normal: 2, low: 1 }
export const PriorityText = ({ priority }: { priority: Priority }) => (
  <span className={`inline-flex items-center gap-1.5 align-middle whitespace-nowrap ${priority === 'urgent' ? 'font-medium text-danger-ink' : priority === 'high' ? 'text-ink' : 'text-ink-muted'}`}>
    <svg viewBox="0 0 16 16" className="size-4 shrink-0" fill="currentColor" aria-hidden="true">
      {[1, 2, 3, 4].map((bar) => (
        <rect key={bar} x={bar * 4 - 3} y={13 - bar * 2.75} width="2.5" height={bar * 2.75} rx="0.75" opacity={bar <= BARS[priority] ? 1 : 0.25} />
      ))}
    </svg>
    {PRIORITY_LABELS[priority]}
  </span>
)

/** The due date, with a word when it is near or past. */
export function DueText({ task, prefix, empty = 'No date', oneLine }: { task: Pick<TaskRow, 'due' | 'daysLate' | 'status'>; prefix?: string; empty?: string; oneLine?: boolean }) {
  const today = useToday()
  if (!task.due) return empty ? <span className="text-ink-muted">{empty}</span> : null
  return (
    <span className={`inline-flex items-center gap-x-2 gap-y-1 ${oneLine ? '' : 'flex-wrap'}`}>
      <span className="whitespace-nowrap">
        {prefix}
        {formatDay(task.due)}
      </span>
      {task.daysLate > 0 && <ITag color="error" className="shrink-0">{`${task.daysLate} ${task.daysLate === 1 ? 'day' : 'days'} late`}</ITag>}
      {task.status !== 'done' && task.due === today && (
        <ITag color="warning" className="shrink-0">
          Due today
        </ITag>
      )}
    </span>
  )
}

/** The first letters of the first and the last word. */
const initials = (name: string) => {
  const words = name.split(/\s+/)
  return `${words[0]?.[0] ?? ''}${words.length > 1 ? (words.at(-1)?.[0] ?? '') : ''}`.toUpperCase()
}
export const Person = ({ name }: { name: string | null }) =>
  name ? (
    <span className="inline-flex min-w-0 items-center gap-2">
      <IAvatar size={24} aria-hidden="true" className="shrink-0">
        <span className="text-[0.625rem] font-semibold">{initials(name)}</span>
      </IAvatar>
      <span className="min-w-0">{name}</span>
    </span>
  ) : (
    <span className="text-ink-muted">Nobody</span>
  )

const PROJECT_COLOR: Record<ProjectStatus, string> = { planned: 'default', active: 'processing', hold: 'warning', completed: 'success' }
export const ProjectStatusTag = ({ status }: { status: ProjectStatus }) => (
  <ITag color={PROJECT_COLOR[status]} className="shrink-0">
    {PROJECT_STATUS_LABELS[status]}
  </ITag>
)
