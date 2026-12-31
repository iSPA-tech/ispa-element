import { IButton, IEmpty, IPagination, ISelect, ISkeleton } from '@ispa-tech/element-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { api } from '../api'
import { PAGE_SIZE, type TaskQuery, type TaskRow } from '../data/api'
import { SORTS, type Sort } from '../domain/rules'
import { PRIORITIES, PRIORITY_LABELS, STATUS_LABELS, STATUSES, type Status } from '../domain/types'
import { BoardIcon, ListIcon } from '../icons'
import { useFollowFocus } from '../keep-focus'
import { done } from '../notify'
import { useListQuery } from '../use-list-query'
import { useLoader } from '../use-loader'
import { useTableWidth } from '../use-media'
import { useMoveTask } from '../use-move-task'
import { LoadError } from './LoadError'
import { SearchInput } from './SearchInput'
import { TaskBoard } from './TaskBoard'
import { TaskDialog } from './TaskDialog'
import { TaskTable } from './TaskTable'

const DEFAULTS = { view: 'list', q: '', project: '', assignee: '', priority: '', due: '', status: '', sort: 'due', column: 'todo' }
const ALLOWED = { view: ['list', 'board'], priority: PRIORITIES, due: ['late', 'today', 'week', 'none'], status: ['all', ...STATUSES], sort: SORTS, column: STATUSES }
const CLEARED = { q: '', project: '', assignee: '', priority: '', due: '', status: '' }

const PRIORITY_OPTIONS = [{ value: '', label: 'Any priority' }, ...PRIORITIES.map((value) => ({ value, label: PRIORITY_LABELS[value] }))]
const DUE_OPTIONS = [
  { value: '', label: 'Any due date' },
  { value: 'late', label: 'Late' },
  { value: 'today', label: 'Due today' },
  { value: 'week', label: 'Due this week' },
  { value: 'none', label: 'No date' },
]
const STATUS_OPTIONS = [{ value: '', label: 'Open tasks' }, ...STATUSES.map((value) => ({ value, label: STATUS_LABELS[value] })), { value: 'all', label: 'Open and done' }]
/** On a phone the table has no headers to sort by. */
const SORT_OPTIONS: Array<{ value: Sort; label: string }> = [
  { value: 'due', label: 'Earliest first' },
  { value: 'priority', label: 'Most urgent first' },
  { value: 'title', label: 'By title' },
  { value: 'assignee', label: 'By assignee' },
  { value: 'status', label: 'By status' },
]

interface Props {
  /** The page of one project. */
  projectId?: string
  /** The caller has the button that adds a task: `true` opens the dialog. */
  adding: boolean
  onAdding: (open: boolean) => void
  /** Something was saved, moved or deleted. */
  onChanged?: () => void
}

/** Tasks as a list or as a board, with the filters that both share. Everything that is chosen stands in the address. */
export function TasksView({ projectId, adding, onAdding, onChanged }: Props) {
  const navigate = useNavigate()
  const wide = useTableWidth()
  const { query, apply, linkTo } = useListQuery(DEFAULTS, ALLOWED)
  const board = query.view === 'board'
  const filter: TaskQuery = { ...query, project: projectId ?? query.project, sort: query.sort as Sort }

  // One loader for both views, and the view goes with the answer: the rows of one never stand under the headings of the other.
  // The column of a phone is no question to the server.
  const { data, loading, failed, reload } = useLoader(JSON.stringify([projectId, board, { ...query, column: '' }]), async () =>
    board ? { view: 'board' as const, ...(await api.board(filter)) } : { view: 'list' as const, ...(await api.tasks(filter)) },
  )
  const { data: choices } = useLoader('', api.choices)

  // A page past the end, for example after its last task left the list.
  useEffect(() => {
    if (!loading && data?.view === 'list' && !data.rows.length && data.total) apply({ page: Math.ceil(data.total / PAGE_SIZE) }, 'replace')
  }, [data, loading])

  const region = useRef<HTMLElement>(null)
  const follow = useFollowFocus(region, data)
  const changed = (id: string, control: string) => {
    follow(id, control)
    void reload({ quiet: true })
    onChanged?.()
  }
  const { moving, move } = useMoveTask((id) => changed(id, 'status'))

  const [editing, setEditing] = useState<string>()
  function saved(task: TaskRow) {
    if (adding) done(`Added ${task.ref}`, { label: 'Open', onClick: () => void navigate(`/tasks/${task.id}`) })
    else done(`${task.ref} saved`)
    changed(task.id, 'edit')
    close()
  }
  function close() {
    setEditing(undefined)
    onAdding(false)
  }

  const table = { inProject: Boolean(projectId), moving, onMove: move, onEdit: (task: TaskRow) => setEditing(task.id) }
  const empty = data?.all ? (
    <IEmpty title="No matching tasks" description="Change the search or the filters." action={<IButton onClick={() => apply(CLEARED)}>Clear filters</IButton>} />
  ) : (
    <IEmpty title="No tasks yet" description="Add the first one with Add task." />
  )
  const chosen = Object.keys(CLEARED).filter((name) => name !== 'q' && query[name as keyof typeof CLEARED] && !(board && name === 'status')).length
  /** On a phone the filters are folded, so that the tasks start near the top. */
  const [unfolded, setUnfolded] = useState(false)

  return (
    <>
      <div role="search" className="mt-6 grid grid-cols-[minmax(0,1fr)_auto] gap-3 md:grid-cols-3 xl:flex">
        <SearchInput className="xl:min-w-56 xl:flex-1" value={query.q} label="Search tasks" placeholder={projectId ? 'Title, number or person' : 'Title, number, project or person'} onSearch={(q) => apply({ q }, 'replace')} />
        {!wide && (
          <IButton aria-expanded={unfolded} aria-controls="filters" onClick={() => setUnfolded(!unfolded)}>
            {chosen ? `Filters (${chosen})` : 'Filters'}
          </IButton>
        )}
        <div id="filters" className={`${unfolded ? 'grid' : 'hidden'} col-span-2 grid-cols-2 gap-3 md:contents`}>
          {!projectId && (
            <ISelect
              className="w-full xl:w-44"
              aria-label="Project"
              value={query.project}
              options={[{ value: '', label: 'All projects' }, ...(choices?.projects ?? []).map((p) => ({ value: p.id, label: p.name }))]}
              onChange={(project) => apply({ project })}
            />
          )}
          <ISelect
            className="w-full xl:w-40"
            aria-label="Assignee"
            value={query.assignee}
            options={[{ value: '', label: 'Everyone' }, ...(choices?.members ?? []).map((m) => ({ value: m.id, label: m.name })), { value: 'none', label: 'Nobody' }]}
            onChange={(assignee) => apply({ assignee })}
          />
          <ISelect className="w-full xl:w-34" aria-label="Priority" value={query.priority} options={PRIORITY_OPTIONS} onChange={(priority) => apply({ priority })} />
          <ISelect className="w-full xl:w-36" aria-label="Due" value={query.due} options={DUE_OPTIONS} onChange={(due) => apply({ due })} />
          {!board && <ISelect className="w-full xl:w-36" aria-label="Status" value={query.status} options={STATUS_OPTIONS} onChange={(status) => apply({ status })} />}
          {!board && !wide && <ISelect<Sort> className="w-full" aria-label="Sort" value={query.sort as Sort} options={SORT_OPTIONS} onChange={(sort) => apply({ sort })} />}
        </div>
      </div>

      <div className="mt-3 flex min-h-9 items-center gap-4 text-sm text-ink-muted">
        <p role="status" data-testid="count">
          {loading ? 'Loading tasks' : data && !failed ? `${data.total} ${data.total === 1 ? 'task' : 'tasks'}` : ''}
        </p>
        {(chosen > 0 || query.q) && (
          <IButton variant="link" size="sm" onClick={() => apply(CLEARED)}>
            Clear filters
          </IButton>
        )}
        <nav aria-label="View" className="ml-auto flex gap-1">
          {([['list', 'List', ListIcon], ['board', 'Board', BoardIcon]] as const).map(([view, label, icon]) => (
            <Link
              key={view}
              to={linkTo({ view })}
              aria-current={query.view === view ? 'page' : undefined}
              className={`flex min-h-9 items-center gap-2 rounded-md px-3 font-medium ${query.view === view ? 'bg-primary-soft text-primary-ink' : 'text-ink-muted hover:bg-surface-hover hover:text-ink'}`}
            >
              {icon}
              {label}
            </Link>
          ))}
        </nav>
      </div>

      <section ref={region} aria-label={board ? 'Task board' : 'Task list'} aria-busy={loading} tabIndex={-1} className="mt-3">
        {failed && <LoadError className="mb-3" message="The tasks did not load." onRetry={() => void reload()} />}
        {data?.view === 'board' && board ? (
          failed ? null : data.total ? (
            <div className={loading ? 'opacity-60' : undefined}>
              <TaskBoard
                {...table}
                columns={data.columns}
                column={query.column as Status}
                onColumn={(column) => apply({ column }, 'replace')}
                listOf={(status) => linkTo({ view: 'list', status })}
              />
            </div>
          ) : (
            <div className="rounded-lg border border-border bg-surface py-6">{empty}</div>
          )
        ) : data?.view === 'list' && !board ? (
          failed ? null : (
            <TaskTable {...table} rows={data.rows} loading={loading} sort={query.sort as Sort} onSort={wide ? (sort) => apply({ sort }) : undefined} empty={empty} />
          )
        ) : (
          !failed && <ISkeleton lines={10} className="rounded-lg border border-border bg-surface p-4" />
        )}
        {data?.view === 'list' && !board && !failed && data.total > PAGE_SIZE && (
          <div className="mt-4 flex justify-end">
            <IPagination current={query.page} pageSize={PAGE_SIZE} total={data.total} showSizeChanger={false} onChange={(page) => apply({ page })} />
          </div>
        )}
      </section>

      {(adding || editing !== undefined) && <TaskDialog taskId={editing ?? null} projectId={projectId ?? query.project} onSaved={saved} onClose={close} />}
    </>
  )
}
