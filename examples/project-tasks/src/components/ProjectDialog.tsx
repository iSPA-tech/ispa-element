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
      {({ values, control, item }, { members, numbered }) => (
        <>
          <IFormItem className="sm:col-span-2" {...item('name')} label="Name" required>
            <IInput
              {...control('name')}
              maxLength={NAME_MAX}
              autoComplete="off"
              onChange={(event) => {
                control('name').onChange(event)
                if (!ownKey.current) control('key').onChange(suggestKey(event.target.value))
              }}
            />
          </IFormItem>
          <IFormItem {...item('key')} label="Key" required help={numbered ? 'It stays: tasks are named after it.' : `Tasks are called ${normalizeKey(values.key) || 'WEB'}-1, ${normalizeKey(values.key) || 'WEB'}-2`}>
            <IInput
              {...control('key')}
              maxLength={5}
              disabled={numbered}
              autoComplete="off"
              onChange={({ target }) => {
                ownKey.current = target.value !== ''
                control('key').onChange(target.value.toUpperCase())
              }}
            />
          </IFormItem>
          <IFormItem {...item('status')} label="Status" required>
            <ISelect<ProjectStatus> {...control('status')} options={PROJECT_STATUSES.map((value) => ({ value, label: PROJECT_STATUS_LABELS[value] }))} />
          </IFormItem>
          <IFormItem {...item('start')} label="Start" required>
            <DateField {...control('start')} />
          </IFormItem>
          <IFormItem {...item('due')} label="Due" required>
            <DateField {...control('due')} />
          </IFormItem>
          <IFormItem className="sm:col-span-2" {...item('leadId')} label="Lead" required>
            <ISelect {...control('leadId')} options={members.map((m) => ({ value: m.id, label: m.name }))} />
          </IFormItem>
          <IFormItem className="sm:col-span-2" {...item('description')} label="Description">
            <ITextarea {...control('description')} autoSize={{ minRows: 3, maxRows: 10 }} />
          </IFormItem>
        </>
      )}
    </RecordDialog>
  )
}
