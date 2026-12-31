import { IButton, ISkeleton, ITable, type ITableColumn, type ITableProps } from '@ispa-tech/element-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { TaskRow } from '../data/api'
import type { Sort } from '../domain/rules'
import type { Status } from '../domain/types'
import { DueText, Person, PriorityText } from './marks'
import { StatusSelect } from './StatusSelect'
import { TablePanel } from './TablePanel'

interface Props {
  rows: TaskRow[]
  loading?: boolean
  /** The page of one project: its name would be the same in every row. */
  inProject?: boolean
  moving: ReadonlySet<string>
  onMove: (task: TaskRow, status: Status) => void
  onEdit: (task: TaskRow) => void
  /** Without them the headers do not sort. */
  sort?: Sort
  onSort?: (sort: Sort) => void
  empty: ReactNode
}

/** Tasks as a table, and in a narrow box as records. */
export function TaskTable({ rows, loading = false, inProject, moving, onMove, onEdit, sort, onSort, empty }: Props) {
  const status = (task: TaskRow) => <StatusSelect task={task} busy={moving.has(task.id)} onMove={(next) => onMove(task, next)} />
  const edit = (task: TaskRow) => (
    <IButton size="sm" className="max-md:min-h-8" data-control="edit" aria-label={`Edit ${task.ref} ${task.title}`} onClick={() => onEdit(task)}>
      Edit
    </IButton>
  )

  const sorted = (key: string): Pick<ITableColumn<TaskRow>, 'key' | 'sorter' | 'sortOrder'> =>
    onSort ? { key, sorter: true, sortOrder: sort === key ? 'ascend' : sort === `-${key}` ? 'descend' : null } : { key }

  const columns: Array<ITableColumn<TaskRow>> = [
    {
      ...sorted('title'),
      title: 'Task',
      render: (_, task) => (
        <div data-record={task.id}>
          <TaskLink task={task} />
          {!inProject && <p className="mt-0.5 text-sm wrap-anywhere text-ink-muted">{task.project}</p>}
        </div>
      ),
    },
    { ...sorted('assignee'), title: 'Assignee', fold: 'lg', render: (_, task) => <Person name={task.assignee} /> },
    { ...sorted('priority'), title: 'Priority', render: (_, task) => <PriorityText priority={task.priority} /> },
    { ...sorted('due'), title: 'Due', render: (_, task) => <DueText task={task} /> },
    { ...sorted('status'), title: 'Status', render: (_, task) => <span data-record={task.id}>{status(task)}</span> },
    { key: 'actions', title: 'Actions', align: 'right', label: false, render: (_, task) => <span data-record={task.id}>{edit(task)}</span> },
  ]
  const changed: ITableProps<TaskRow>['onChange'] = (_page, _filters, { columnKey, order }) =>
    // The third press on a header takes the order away: the list goes back to its own.
    onSort?.(!order ? 'due' : order === 'ascend' ? (columnKey as Sort) : (`-${columnKey}` as Sort))

  return (
    <TablePanel>
      <ITable<TaskRow>
        columns={columns}
        dataSource={rows}
        rowKey="id"
        size="small"
        loading={loading && rows.length > 0}
        pagination={false}
        stack
        caption="Tasks"
        onChange={changed}
        emptyText={loading ? <ISkeleton className="py-3" lines={10} /> : empty}
      />
    </TablePanel>
  )
}

export const TaskLink = ({ task }: { task: TaskRow }) => (
  <>
    <span className="mr-2 text-sm whitespace-nowrap text-ink-muted tabular-nums">{task.ref}</span>
    <Link to={`/tasks/${task.id}`} draggable={false} className="font-medium wrap-anywhere text-primary-ink hover:underline">
      {task.title}
    </Link>
  </>
)
