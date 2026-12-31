import { IFormItem, IInput, ISelect, ITextarea } from '@ispa-tech/element-react'
import { api } from '../api'
import type { TaskRow } from '../data/api'
import { formatDay } from '../domain/dates'
import { closedRefusal, dueWarning, taskRefusals, TITLE_MAX } from '../domain/rules'
import { PRIORITIES, PRIORITY_LABELS, STATUS_LABELS, STATUSES, type Priority, type Status, type TaskInput } from '../domain/types'
import { DateField } from './DateField'
import { RecordDialog } from './RecordDialog'

type Choices = Awaited<ReturnType<typeof api.choices>>

interface Props {
  /** `null` adds a task. */
  taskId: string | null
  /** The project of a new task, when the page knows it. */
  projectId?: string
  onSaved: (task: TaskRow) => void
  onClose: () => void
}

export function TaskDialog({ taskId, projectId = '', onSaved, onClose }: Props) {
  async function load() {
    const [choices, found] = await Promise.all([api.choices(), taskId === null ? undefined : api.task(taskId)])
    if (found === null) return null
    const task = found?.task
    const input: TaskInput = {
      title: task?.title ?? '',
      projectId: task?.projectId ?? projectId,
      status: task?.status ?? 'todo',
      priority: task?.priority ?? 'normal',
      assigneeId: task?.assigneeId ?? null,
      due: task?.due ?? null,
      description: task?.description ?? '',
    }
    return { input, revision: task?.revision, extra: { ...choices, closed: task?.closed ?? false } }
  }

  return (
    <RecordDialog<TaskInput, Choices & { closed: boolean }, TaskRow>
      title={taskId === null ? 'Add task' : 'Edit task'}
      noun="task"
      load={load}
      check={taskRefusals}
      save={(input, revision) => api.saveTask(taskId, input, revision)}
      onSaved={onSaved}
      onClose={onClose}
    >
      {({ values, control, item }, { members, projects, closed }) => {
        const project = projects.find((p) => p.id === values.projectId)
        return (
          <>
            <IFormItem className="sm:col-span-2" {...item('title')} label="Title" required>
              <IInput {...control('title')} maxLength={TITLE_MAX} autoComplete="off" />
            </IFormItem>
            <IFormItem className="sm:col-span-2" {...item('projectId')} label="Project" required help={taskId === null ? undefined : 'A task stays in its project.'}>
              <ISelect
                {...control('projectId')}
                value={values.projectId || null}
                disabled={taskId !== null}
                placeholder="Choose a project"
                options={projects.map((p) => ({ value: p.id, label: p.status === 'completed' ? `${p.name} (completed)` : p.name, disabled: Boolean(closedRefusal(p)) }))}
              />
            </IFormItem>
            <IFormItem {...item('assigneeId')} label="Assignee">
              <ISelect
                allowClear
                {...control('assigneeId')}
                placeholder="Nobody"
                options={members.map((m) => ({ value: m.id, label: m.name }))}
              />
            </IFormItem>
            <IFormItem {...item('status')} label="Status" required help={closed ? 'The project is completed. Reopen it to change the status.' : undefined}>
              <ISelect<Status> {...control('status')} disabled={closed} options={STATUSES.map((value) => ({ value, label: STATUS_LABELS[value] }))} />
            </IFormItem>
            <IFormItem {...item('priority')} label="Priority" required>
              <ISelect<Priority> {...control('priority')} options={PRIORITIES.map((value) => ({ value, label: PRIORITY_LABELS[value] }))} />
            </IFormItem>
            <IFormItem
              {...item('due')}
              label="Due"
              status={!item('due').error && dueWarning(values.due, project) ? 'warning' : undefined}
              help={project && dueWarning(values.due, project) ? `After the project, which is due on ${formatDay(project.due)}` : undefined}
            >
              <DateField optional {...control('due')} placeholder="No date" />
            </IFormItem>
            <IFormItem className="sm:col-span-2" {...item('description')} label="Description">
              <ITextarea {...control('description')} autoSize={{ minRows: 3, maxRows: 10 }} />
            </IFormItem>
          </>
        )
      }}
    </RecordDialog>
  )
}
