import { ISelect } from '@ispa-tech/element-react'
import type { TaskRow } from '../data/api'
import { STATUS_LABELS, STATUSES, type Status } from '../domain/types'
import { StatusIcon, StatusText } from './marks'

/** Beside a mouse the field shows its frame only under the pointer or with the focus: a frame in every row is louder than the tasks. */
const QUIET = 'md:[&:not(:hover,:focus-within)_[data-part=field]]:shadow-none md:[&:not(:hover,:focus-within)_[data-part=field]]:bg-transparent'

const OPTIONS = STATUSES.map((value) => ({ value, label: STATUS_LABELS[value] }))

/**
 * Moves a task to another status, with the mouse, a finger or the keyboard. In a completed project it is only text. While a
 * move is on its way it stays focusable and takes no second one: the caller ignores it.
 */
export function StatusSelect({ task, busy, onMove, className = 'w-34' }: { task: TaskRow; busy: boolean; onMove: (status: Status) => void; className?: string }) {
  if (task.closed) return <StatusText status={task.status} />
  return (
    <span className="inline-flex max-w-full items-center gap-1">
      <StatusIcon status={task.status} />
      <ISelect<Status>
        className={`${className} ${QUIET}`}
        size="sm"
        data-control="status"
        aria-label={`Status of ${task.ref} ${task.title}`}
        options={OPTIONS}
        value={task.status}
        loading={busy}
        onChange={(status) => status && onMove(status)}
      />
    </span>
  )
}
