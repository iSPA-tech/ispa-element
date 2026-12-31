import { IFormItem, IInput, ISelect, ITextarea } from '@ispa-tech/element-react'
import { useRef } from 'react'
import { api } from '../api'
import type { ProjectRow } from '../data/api'
import { ME } from '../data/seed'
import { addDays, today } from '../domain/dates'
import { NAME_MAX, normalizeKey, projectRefusals, suggestKey } from '../domain/rules'
import { PROJECT_STATUS_LABELS, PROJECT_STATUSES, type Member, type ProjectInput, type ProjectStatus } from '../domain/types'
import { DateField } from './DateField'
import { RecordDialog } from './RecordDialog'

/** `projectId` is `null` for a new project. */
export function ProjectDialog({ projectId, onSaved, onClose }: { projectId: string | null; onSaved: (project: ProjectRow) => void; onClose: () => void }) {
  /** Until a key is typed, a new project gets the one its name suggests. */
  const ownKey = useRef(projectId !== null)

  async function load() {
    const [{ members }, project] = await Promise.all([api.choices(), projectId === null ? undefined : api.project(projectId)])
    if (project === null) return null
    const input: ProjectInput = {
      name: project?.name ?? '',
      key: project?.key ?? '',
      status: project?.status ?? 'active',
      leadId: project?.leadId ?? ME,
      start: project?.start ?? today(),
      due: project?.due ?? addDays(today(), 30),
      description: project?.description ?? '',
    }
    return { input, revision: project?.revision, extra: { members, numbered: (project?.next ?? 1) > 1 } }
  }

  return (
    <RecordDialog<ProjectInput, { members: Member[]; numbered: boolean }, ProjectRow>
      title={projectId === null ? 'Add project' : 'Edit project'}
      noun="project"
      load={load}
      check={projectRefusals}
      save={(input, revision) => api.saveProject(projectId, input, revision)}
      onSaved={onSaved}
      onClose={onClose}
    >
      {({ values, set, errors }, { members, numbered }) => (
        <>
          <IFormItem className="sm:col-span-2" label="Name" required error={errors.name}>
            <IInput
              value={values.name}
              maxLength={NAME_MAX}
              autoComplete="off"
              onChange={({ target }) => set({ name: target.value, ...(!ownKey.current && { key: suggestKey(target.value) }) })}
            />
          </IFormItem>
          <IFormItem label="Key" required error={errors.key} help={numbered ? 'It stays: tasks are named after it.' : `Tasks are called ${normalizeKey(values.key) || 'WEB'}-1, ${normalizeKey(values.key) || 'WEB'}-2`}>
            <IInput
              value={values.key}
              maxLength={5}
              disabled={numbered}
              autoComplete="off"
              onChange={({ target }) => {
                ownKey.current = target.value !== ''
                set({ key: target.value.toUpperCase() })
              }}
            />
          </IFormItem>
          <IFormItem label="Status" required error={errors.status}>
            <ISelect<ProjectStatus> value={values.status} options={PROJECT_STATUSES.map((value) => ({ value, label: PROJECT_STATUS_LABELS[value] }))} onChange={(next) => next && set({ status: next })} />
          </IFormItem>
          <IFormItem label="Start" required error={errors.start}>
            <DateField value={values.start} onChange={(start) => start && set({ start })} />
          </IFormItem>
          <IFormItem label="Due" required error={errors.due}>
            <DateField value={values.due} onChange={(due) => due && set({ due })} />
          </IFormItem>
          <IFormItem className="sm:col-span-2" label="Lead" required error={errors.leadId}>
            <ISelect value={values.leadId} options={members.map((m) => ({ value: m.id, label: m.name }))} onChange={(next) => next && set({ leadId: next })} />
          </IFormItem>
          <IFormItem className="sm:col-span-2" label="Description" error={errors.description}>
            <ITextarea value={values.description} autoSize={{ minRows: 3, maxRows: 10 }} onChange={(event) => set({ description: event.target.value })} />
          </IFormItem>
        </>
      )}
    </RecordDialog>
  )
}
