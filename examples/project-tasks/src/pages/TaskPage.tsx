import { IBreadcrumb, IButton, ICard, IDescriptions, IEmpty, ITimeline, ITimelineItem } from '@ispa-tech/element-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { api } from '../api'
import { LoadError } from '../components/LoadError'
import { DueText, Person, PriorityText } from '../components/marks'
import { PageHeader } from '../components/PageHeader'
import { RecordLoading } from '../components/RecordLoading'
import { StatusSelect } from '../components/StatusSelect'
import { TaskDialog } from '../components/TaskDialog'
import { formatDay, formatMoment } from '../domain/dates'
import { href } from '../links'
import { done } from '../notify'
import { useLoader } from '../use-loader'
import { useMoveTask } from '../use-move-task'
import { useRemoveTask } from '../use-remove'
import { useTitle } from '../use-title'
import { NotFoundPage } from './NotFoundPage'

/** One task: what it is, who does it, and what happened to it. */
export function TaskPage() {
  const id = useParams().id!
  const navigate = useNavigate()
  const { data, loading, failed, reload } = useLoader(id, () => api.task(id))
  const task = data?.task
  useTitle(task ? `${task.ref} ${task.title}` : 'Task')

  const { moving, move } = useMoveTask(() => void reload({ quiet: true }))
  const remove = useRemoveTask(() => void navigate('/tasks'))
  const [editing, setEditing] = useState(false)

  if (data === null) return <NotFoundPage title="Task not found" note="It was deleted, or no task has this address." back="/tasks" label="Back to tasks" />
  return (
    <>
      <IBreadcrumb
        items={[
          { label: 'Projects', href: href('/projects') },
          ...(task ? [{ label: task.project, href: href(`/projects/${task.projectId}`) }] : []),
          { label: task?.ref ?? 'Task' },
        ]}
      />
      {/* While the task loads, the page still has its level 1 heading. */}
      {!task && <h1 className="sr-only">Task</h1>}
      {failed && <LoadError className="mt-4" message="The task did not load." onRetry={() => void reload()} />}
      {loading && !task && <RecordLoading />}
      {task && (
        <div className="mt-4 space-y-6">
          <PageHeader title={task.title} before={task.ref}>
            <IButton onClick={() => remove(task)}>Delete</IButton>
            <IButton variant="primary" onClick={() => setEditing(true)}>
              Edit
            </IButton>
          </PageHeader>

          <ICard>
            <IDescriptions
              className="-mb-4"
              column={{ xs: 1, sm: 2, lg: 3 }}
              items={[
                { label: 'Status', value: <StatusSelect task={task} busy={moving.has(task.id)} onMove={(status) => void move(task, status)} /> },
                { label: 'Assignee', value: <Person name={task.assignee} /> },
                { label: 'Due', value: <DueText task={task} /> },
                { label: 'Priority', value: <PriorityText priority={task.priority} /> },
                {
                  label: 'Project',
                  value: (
                    <Link to={`/projects/${task.projectId}`} className="wrap-anywhere text-primary-ink hover:underline">
                      {task.project}
                    </Link>
                  ),
                },
                { label: task.completed ? 'Done' : 'Added', value: formatDay(task.completed ?? task.created) },
              ]}
            />
          </ICard>

          <ICard title={<h2 className="text-base font-semibold">Description</h2>}>
            {task.description ? <p className="max-w-prose whitespace-pre-line wrap-anywhere">{task.description}</p> : <p className="text-ink-muted">No description.</p>}
          </ICard>

          <ICard title={<h2 className="text-base font-semibold">History</h2>}>
            {data.activity.length ? (
              <ITimeline aria-label="History">
                {data.activity.map((item) => (
                  <ITimelineItem key={item.id} color="gray">
                    <p className="wrap-anywhere">{item.text}</p>
                    <p className="text-sm text-ink-muted">{formatMoment(item.at)}</p>
                  </ITimelineItem>
                ))}
              </ITimeline>
            ) : (
              <IEmpty simple title="No changes yet" />
            )}
          </ICard>
        </div>
      )}

      {editing && (
        <TaskDialog
          taskId={id}
          onClose={() => setEditing(false)}
          onSaved={(saved) => {
            setEditing(false)
            done(`${saved.ref} saved`)
            void reload({ quiet: true })
          }}
        />
      )}
    </>
  )
}
