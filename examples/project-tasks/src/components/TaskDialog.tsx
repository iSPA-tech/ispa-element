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
      {({ values, set, errors }, { members, projects, closed }) => {
        const project = projects.find((p) => p.id === values.projectId)
        return (
          <>
            <IFormItem className="sm:col-span-2" label="Title" required error={errors.title}>
              <IInput value={values.title} maxLength={TITLE_MAX} autoComplete="off" onChange={(event) => set({ title: event.target.value })} />
            </IFormItem>
            <IFormItem className="sm:col-span-2" label="Project" required error={errors.projectId} help={taskId === null ? undefined : 'A task stays in its project.'}>
              <ISelect
                value={values.projectId || null}
                disabled={taskId !== null}
                placeholder="Choose a project"
                options={projects.map((p) => ({ value: p.id, label: p.status === 'completed' ? `${p.name} (completed)` : p.name, disabled: Boolean(closedRefusal(p)) }))}
                onChange={(next) => set({ projectId: next ?? '' })}
              />
            </IFormItem>
            <IFormItem label="Assignee" error={errors.assigneeId}>
              <ISelect
                allowClear
                value={values.assigneeId}
                placeholder="Nobody"
                options={members.map((m) => ({ value: m.id, label: m.name }))}
                onChange={(next) => set({ assigneeId: next ?? null })}
              />
            </IFormItem>
            <IFormItem label="Status" required error={errors.status} help={closed ? 'The project is completed. Reopen it to change the status.' : undefined}>
              <ISelect<Status> value={values.status} disabled={closed} options={STATUSES.map((value) => ({ value, label: STATUS_LABELS[value] }))} onChange={(next) => next && set({ status: next })} />
            </IFormItem>
            <IFormItem label="Priority" required error={errors.priority}>
              <ISelect<Priority> value={values.priority} options={PRIORITIES.map((value) => ({ value, label: PRIORITY_LABELS[value] }))} onChange={(next) => next && set({ priority: next })} />
            </IFormItem>
            <IFormItem
              label="Due"
              error={errors.due}
              status={!errors.due && dueWarning(values.due, project) ? 'warning' : undefined}
              help={project && dueWarning(values.due, project) ? `After the project, which is due on ${formatDay(project.due)}` : undefined}
            >
              <DateField optional value={values.due} placeholder="No date" onChange={(due) => set({ due })} />
            </IFormItem>
            <IFormItem className="sm:col-span-2" label="Description" error={errors.description}>
              <ITextarea value={values.description} autoSize={{ minRows: 3, maxRows: 10 }} onChange={(event) => set({ description: event.target.value })} />
            </IFormItem>
          </>
        )
      }}
    </RecordDialog>
  )
}
