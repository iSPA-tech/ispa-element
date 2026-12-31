import { IButton, IChipGroup } from '@ispa-tech/element-react'
import { useState, type DragEvent } from 'react'
import { Link } from 'react-router'
import type { BoardColumn, TaskRow } from '../data/api'
import { formatDay } from '../domain/dates'
import { STATUS_LABELS, type Status } from '../domain/types'
import { useTableWidth } from '../use-media'
import { DueText, Person, PriorityText, StatusIcon } from './marks'
import { StatusSelect } from './StatusSelect'
import { TaskLink } from './TaskTable'

interface Props {
  columns: BoardColumn[]
  inProject?: boolean
  moving: ReadonlySet<string>
  onMove: (task: TaskRow, status: Status) => void
  onEdit: (task: TaskRow) => void
  /** On a phone one column is on screen, and this is it. */
  column: Status
  onColumn: (status: Status) => void
  /** The list of every task of a column that is cut off. */
  listOf: (status: Status) => string
}

/** The tasks by status. A card moves with the select on it, which works with a keyboard and a finger, or is dragged with a mouse. */
export function TaskBoard({ columns, inProject, moving, onMove, onEdit, column, onColumn, listOf }: Props) {
  const wide = useTableWidth()
  const [dragged, setDragged] = useState<TaskRow>()
  const [over, setOver] = useState<Status>()

  const shown = wide ? columns : columns.filter((c) => c.status === column)
  const dropOn = (status: Status) => ({
    onDragOver(event: DragEvent) {
      if (!dragged || dragged.status === status) return
      event.preventDefault()
      setOver(status)
    },
    onDragLeave(event: DragEvent) {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver((now) => (now === status ? undefined : now))
    },
    onDrop(event: DragEvent) {
      event.preventDefault()
      if (dragged) onMove(dragged, status)
    },
  })

  return (
    <>
      {!wide && (
        <IChipGroup
          className="mb-3"
          label="Column"
          hideLabel
          size="sm"
          value={column}
          options={columns.map((c) => ({ value: c.status, label: STATUS_LABELS[c.status], count: c.total }))}
          onChange={(next) => onColumn(next as Status)}
        />
      )}
      <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-4">
        {shown.map(({ status, rows, total }) => (
          <section
            key={status}
            aria-label={`${STATUS_LABELS[status]}, ${total} ${total === 1 ? 'task' : 'tasks'}`}
            className={`rounded-lg p-2 ${over === status ? 'bg-primary-soft outline-2 outline-focus outline-dashed' : 'bg-surface-sunken'}`}
            {...dropOn(status)}
          >
            <h2 className="flex items-center gap-2 px-1 py-1 text-sm font-semibold max-md:sr-only">
              <StatusIcon status={status} />
              {STATUS_LABELS[status]}
              <span className="ml-auto font-normal text-ink-muted tabular-nums">{total}</span>
            </h2>
            {rows.length ? (
              <ul role="list" className="mt-1 space-y-2">
                {rows.map((task) => (
                  <li
                    key={task.id}
                    data-record={task.id}
                    draggable={wide && !task.closed && !moving.has(task.id)}
                    onDragStart={(event) => {
                      event.dataTransfer.setData('text/plain', task.ref)
                      event.dataTransfer.effectAllowed = 'move'
                      setDragged(task)
                    }}
                    onDragEnd={() => {
                      setDragged(undefined)
                      setOver(undefined)
                    }}
                    className={`space-y-2 rounded-md border border-border bg-surface p-3 text-sm ${wide && !task.closed ? 'cursor-grab' : ''} ${moving.has(task.id) || dragged?.id === task.id ? 'opacity-60' : ''}`}
                  >
                    <div>
                      <TaskLink task={task} />
                      {!inProject && <p className="mt-0.5 wrap-anywhere text-ink-muted">{task.project}</p>}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                      {task.completed ? (
                        <span>Done {formatDay(task.completed)}</span>
                      ) : (
                        <>
                          <PriorityText priority={task.priority} />
                          <DueText task={task} empty="" />
                        </>
                      )}
                    </div>
                    <Person name={task.assignee} />
                    <div className="flex items-center justify-between gap-2">
                      <StatusSelect className="w-30" task={task} busy={moving.has(task.id)} onMove={(next) => onMove(task, next)} />
                      <IButton size="sm" variant="text" data-control="edit" aria-label={`Edit ${task.ref} ${task.title}`} onClick={() => onEdit(task)}>
                        Edit
                      </IButton>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-1 py-6 text-center text-sm text-ink-muted">No tasks</p>
            )}
            {total > rows.length && (
              <p className="px-1 pt-3 pb-1 text-sm">
                <Link to={listOf(status)} className="text-primary-ink underline underline-offset-2">
                  All {total} in the list
                </Link>
              </p>
            )}
          </section>
        ))}
      </div>
    </>
  )
}
