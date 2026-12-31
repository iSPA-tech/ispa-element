import { IButton, ICard, IEmpty, IProgress, ISkeleton, IStatStrip, IStatTile, ITag, ITimeline, ITimelineItem } from '@ispa-tech/element-react'
import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { api } from '../api'
import { LoadError } from '../components/LoadError'
import { PageHeader } from '../components/PageHeader'
import { TaskDialog } from '../components/TaskDialog'
import { TaskTable } from '../components/TaskTable'
import type { TaskRow } from '../data/api'
import { formatDay, formatMoment } from '../domain/dates'
import { PlusIcon } from '../icons'
import { useFollowFocus } from '../keep-focus'
import { href } from '../links'
import { done } from '../notify'
import { useLoader } from '../use-loader'
import { useMoveTask } from '../use-move-task'
import { useTitle } from '../use-title'

const SHOWN = 6

/** What needs someone now. Every figure leads to the list behind it. */
export function OverviewPage() {
  useTitle()
  const navigate = useNavigate()
  const { data, loading, failed, reload } = useLoader('', api.overview)

  const region = useRef<HTMLElement>(null)
  const follow = useFollowFocus(region, data)
  const changed = (id: string, control: string) => {
    follow(id, control)
    void reload({ quiet: true })
  }
  const { moving, move } = useMoveTask((id) => changed(id, 'status'))
  /** `undefined` is closed, `null` a new task. */
  const [editing, setEditing] = useState<string | null>()
  function saved(task: TaskRow) {
    if (editing === null) done(`Added ${task.ref}`, { label: 'Open', onClick: () => void navigate(`/tasks/${task.id}`) })
    else done(`${task.ref} saved`)
    setEditing(undefined)
    changed(task.id, 'edit')
  }

  const more = (to: string, text: string) => (
    <Link to={to} className="text-sm text-primary-ink underline underline-offset-2">
      {text}
    </Link>
  )

  return (
    <>
      <PageHeader title="Overview" note="The projects and tasks of a small team. This is a demonstration with invented data.">
        <IButton variant="primary" icon={PlusIcon} onClick={() => setEditing(null)}>
          Add task
        </IButton>
      </PageHeader>

      {failed && <LoadError className="mt-6" message="The overview did not load." onRetry={() => void reload()} />}
      {loading && !data && (
        <div className="mt-6 space-y-6">
          <ICard>
            <ISkeleton lines={2} />
          </ICard>
          <ICard>
            <ISkeleton lines={12} role="presentation" aria-hidden="true" />
          </ICard>
        </div>
      )}
      {data && (
        <div className="mt-6 space-y-6">
          <IStatStrip cols={4}>
            <IStatTile label="Late" value={data.late} tone={data.late ? 'danger' : 'default'} href={href('/tasks?due=late')} />
            <IStatTile label="Due this week" value={data.week} href={href('/tasks?due=week')} />
            <IStatTile label="In review" value={data.review} href={href('/tasks?status=review')} />
            <IStatTile label="Without a person" value={data.unassigned} href={href('/tasks?assignee=none')} />
          </IStatStrip>

          <section ref={region} aria-labelledby="attention" tabIndex={-1}>
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="attention" className="text-base font-semibold">
                Late and due this week
              </h2>
              {data.attention.length > SHOWN && more('/tasks', `All ${data.open} open tasks`)}
            </div>
            <TaskTable
              rows={data.attention.slice(0, SHOWN)}
              moving={moving}
              onMove={(task, status) => void move(task, status)}
              onEdit={(task) => setEditing(task.id)}
              empty={<IEmpty title="Nothing is urgent" description="No open task is late or due this week." />}
            />
          </section>

          <div className="grid items-start gap-6 lg:grid-cols-2">
            <ICard title={<h2 className="text-base font-semibold">Active projects</h2>} extra={more('/projects', 'All projects')}>
              {data.projects.length ? (
                <ul role="list" className="-my-3 divide-y divide-border">
                  {data.projects.map((p) => (
                    <li key={p.id} className="space-y-2 py-3">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                        <Link to={`/projects/${p.id}`} className="text-sm font-medium wrap-anywhere text-primary-ink hover:underline">
                          {p.name}
                        </Link>
                        <span className="text-sm text-ink-muted">Due {formatDay(p.due)}</span>
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        <IProgress className="flex-1" size="small" showInfo={false} percent={p.percent} aria-label={`${p.name}: ${p.percent}% done`} />
                        <span className="whitespace-nowrap text-ink-muted tabular-nums">
                          {p.done} of {p.total} done
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <IEmpty simple title="No active project" />
              )}
            </ICard>

            <ICard title={<h2 className="text-base font-semibold">Open tasks per person</h2>}>
              <ul role="list" className="-my-2 divide-y divide-border">
                {data.load.map((member) => (
                  <li key={member.id} className="flex items-center gap-3 py-2">
                    <div className="min-w-0 flex-1">
                      <Link to={`/tasks?assignee=${member.id}`} className="text-sm font-medium text-primary-ink hover:underline">
                        {member.name}
                      </Link>
                      <p className="text-sm text-ink-muted">{member.role}</p>
                    </div>
                    {member.late > 0 && <ITag color="error">{member.late} late</ITag>}
                    <span className="w-14 text-right text-sm tabular-nums">{member.open} open</span>
                  </li>
                ))}
              </ul>
            </ICard>
          </div>

          <ICard title={<h2 className="text-base font-semibold">Recent activity</h2>}>
            {data.activity.length ? (
              <ITimeline aria-label="Recent activity">
                {data.activity.map((item) => (
                  <ITimelineItem key={item.id} color="gray">
                    <p className="wrap-anywhere">{item.text}</p>
                    <p className="text-sm text-ink-muted">{formatMoment(item.at)}</p>
                  </ITimelineItem>
                ))}
              </ITimeline>
            ) : (
              <IEmpty simple title="No activity yet" />
            )}
          </ICard>
        </div>
      )}

      {editing !== undefined && <TaskDialog taskId={editing} onSaved={saved} onClose={() => setEditing(undefined)} />}
    </>
  )
}
