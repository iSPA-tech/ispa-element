import { IAlert, IBreadcrumb, IButton, ICard, IDescriptions, IProgress } from '@ispa-tech/element-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { api } from '../api'
import { LoadError } from '../components/LoadError'
import { Person, ProjectStatusTag } from '../components/marks'
import { PageHeader } from '../components/PageHeader'
import { ProjectDialog } from '../components/ProjectDialog'
import { RecordLoading } from '../components/RecordLoading'
import { TasksView } from '../components/TasksView'
import { formatDay } from '../domain/dates'
import { PlusIcon } from '../icons'
import { href } from '../links'
import { done } from '../notify'
import { useLoader } from '../use-loader'
import { useRemoveProject } from '../use-remove'
import { useTitle } from '../use-title'
import { NotFoundPage } from './NotFoundPage'

/** One project: how far it is, and its tasks. */
export function ProjectPage() {
  const id = useParams().id!
  const navigate = useNavigate()
  const { data: project, loading, failed, reload } = useLoader(id, () => api.project(id))
  useTitle(project?.name ?? 'Project')

  const remove = useRemoveProject(() => void navigate('/projects'))
  const [editing, setEditing] = useState(false)
  const [adding, setAdding] = useState(false)
  const closed = project?.status === 'completed'

  if (project === null) return <NotFoundPage title="Project not found" note="It was deleted, or no project has this address." back="/projects" label="Back to projects" />
  return (
    <>
      <IBreadcrumb items={[{ label: 'Projects', href: href('/projects') }, { label: project?.name ?? 'Project' }]} />
      {!project && <h1 className="sr-only">Project</h1>}
      {failed && <LoadError className="mt-4" message="The project did not load." onRetry={() => void reload()} />}
      {loading && !project && <RecordLoading />}
      {project && (
        <div className="mt-2">
          <PageHeader title={project.name} before={project.key} note={project.description}>
            <IButton onClick={() => remove(project)}>Delete</IButton>
            <IButton onClick={() => setEditing(true)}>Edit project</IButton>
            <IButton variant="primary" icon={PlusIcon} disabled={closed} onClick={() => setAdding(true)}>
              Add task
            </IButton>
          </PageHeader>

          {closed && (
            <IAlert variant="info" className="mt-4">
              This project is completed. To add or reopen tasks, edit it and choose another status.
            </IAlert>
          )}
          <ICard className="mt-6">
            <IDescriptions
              className="-mb-4"
              column={{ xs: 1, sm: 2, lg: 4 }}
              items={[
                { label: 'Status', value: <ProjectStatusTag status={project.status} /> },
                { label: 'Lead', value: <Person name={project.lead} /> },
                { label: 'Time', value: `${formatDay(project.start)} – ${formatDay(project.due)}` },
                {
                  label: 'Done',
                  value: (
                    <span className="flex w-full max-w-60 items-center gap-3">
                      <span className="whitespace-nowrap tabular-nums">
                        {project.done} of {project.total}
                      </span>
                      <IProgress className="flex-1" size="small" showInfo={false} percent={project.percent} aria-label={`${project.percent}% of the tasks are done`} />
                    </span>
                  ),
                },
              ]}
            />
          </ICard>

          <h2 className="sr-only">Tasks</h2>
          <TasksView projectId={id} adding={adding} onAdding={setAdding} onChanged={() => void reload({ quiet: true })} />
        </div>
      )}

      {editing && (
        <ProjectDialog
          projectId={id}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false)
            done('Project saved')
            void reload({ quiet: true })
          }}
        />
      )}
    </>
  )
}
