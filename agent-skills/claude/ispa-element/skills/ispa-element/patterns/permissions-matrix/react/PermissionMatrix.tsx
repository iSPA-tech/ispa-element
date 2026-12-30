// Permissions by role in one table. Column and group boxes show a mixed state; only the changes are saved.
import { IAlert, IButton, ICheckbox } from '@ispa-tech/element-react'
import { useEffect, useRef, useState } from 'react'

type Item = { id: string; label: string }
type Matrix = { roles: Item[]; groups: { label: string; permissions: Item[] }[]; granted: Record<string, string[]> }
type Change = { role: string; permission: string; granted: boolean }
type Props = { load: () => Promise<Matrix>; save: (changes: Change[]) => Promise<unknown> }

const cell = (role: string, permission: string) => `${role}:${permission}`

export default function PermissionMatrix({ load, save }: Props) {
  const [matrix, setMatrix] = useState<Matrix>()
  const [failed, setFailed] = useState<'' | 'load' | 'save'>('')
  const [saving, setSaving] = useState(false)
  const busy = useRef(false)
  const [ticked, setTicked] = useState(new Set<string>())
  const [saved, setSaved] = useState(new Set<string>())
  const [justSaved, setJustSaved] = useState(false)
  const message = useRef<HTMLParagraphElement>(null)
  const everyPermission = matrix?.groups.flatMap((g) => g.permissions) ?? []

  const changes: Change[] = (matrix?.roles ?? []).flatMap((role) =>
    everyPermission
      .filter((p) => ticked.has(cell(role.id, p.id)) !== saved.has(cell(role.id, p.id)))
      .map((p) => ({ role: role.id, permission: p.id, granted: ticked.has(cell(role.id, p.id)) })),
  )
  const dirty = changes.length > 0

  const all = (role: string, permissions: Item[]) => permissions.every((p) => ticked.has(cell(role, p.id)))
  const some = (role: string, permissions: Item[]) => !all(role, permissions) && permissions.some((p) => ticked.has(cell(role, p.id)))
  function tick(role: string, permissions: Item[], on: boolean) {
    setTicked((last) => {
      const next = new Set(last)
      for (const p of permissions) on ? next.add(cell(role, p.id)) : next.delete(cell(role, p.id))
      return next
    })
    setJustSaved(false)
  }

  async function reload() {
    setFailed('')
    try {
      const answer = await load()
      const granted = new Set(Object.entries(answer.granted).flatMap(([role, list]) => list.map((p) => cell(role, p))))
      setSaved(granted)
      setTicked(new Set(granted))
      setMatrix(answer)
    } catch {
      setFailed('load')
    }
  }

  useEffect(() => {
    void reload()
  }, [load])

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  // The Save button is off after a save and cannot keep the focus.
  useEffect(() => {
    if (justSaved) message.current?.focus()
  }, [justSaved])

  async function submit() {
    if (busy.current || !dirty) return
    busy.current = true
    setSaving(true)
    setFailed('')
    setJustSaved(false)
    // What is ticked while the save runs stays a change.
    const sent = new Set(ticked)
    try {
      await save(changes)
      setSaved(sent)
      setJustSaved(true)
    } catch {
      setFailed('save')
    } finally {
      busy.current = false
      setSaving(false)
    }
  }

  return (
    <section className="flex flex-col gap-3">
      <h1 className="text-lg font-semibold">Permissions</h1>
      {failed === 'load' ? (
        <IAlert variant="danger" action={<IButton onClick={() => void reload()}>Retry</IButton>}>
          The permissions did not load.
        </IAlert>
      ) : !matrix ? (
        <p role="status" className="text-sm text-ink-muted">
          Loading
        </p>
      ) : (
        <>
          {failed === 'save' && <IAlert variant="danger">Saving failed. Your changes are still here.</IAlert>}
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-sm">
              <caption className="sr-only">Permissions by role</caption>
              <thead>
                <tr className="border-b border-border">
                  <th scope="col" className="p-2 text-start font-semibold">
                    Permission
                  </th>
                  {matrix.roles.map((role) => (
                    <th key={role.id} scope="col" className="p-2 text-center font-semibold">
                      <span className="flex flex-col items-center gap-1">
                        {role.label}
                        <ICheckbox
                          aria-label={`All permissions for ${role.label}`}
                          checked={all(role.id, everyPermission)}
                          indeterminate={some(role.id, everyPermission)}
                          onChange={(e) => tick(role.id, everyPermission, e.target.checked)}
                        />
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              {matrix.groups.map((group) => (
                <tbody key={group.label}>
                  <tr className="border-b border-border bg-surface-sunken">
                    <th scope="rowgroup" className="p-2 text-start font-semibold">
                      {group.label}
                    </th>
                    {matrix.roles.map((role) => (
                      <td key={role.id} className="p-2 text-center">
                        <ICheckbox
                          aria-label={`All ${group.label} permissions for ${role.label}`}
                          checked={all(role.id, group.permissions)}
                          indeterminate={some(role.id, group.permissions)}
                          onChange={(e) => tick(role.id, group.permissions, e.target.checked)}
                        />
                      </td>
                    ))}
                  </tr>
                  {group.permissions.map((permission) => (
                    <tr key={permission.id} className="border-b border-border">
                      <th scope="row" className="p-2 ps-4 text-start font-normal">
                        {permission.label}
                      </th>
                      {matrix.roles.map((role) => (
                        <td key={role.id} className="p-2 text-center">
                          <ICheckbox
                            aria-label={`${group.label}: ${permission.label} for ${role.label}`}
                            checked={ticked.has(cell(role.id, permission.id))}
                            onChange={(e) => tick(role.id, [permission], e.target.checked)}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <p ref={message} tabIndex={-1} role="status" className="grow rounded-md text-sm text-ink-muted">
              {dirty ? `${changes.length} unsaved changes` : justSaved ? 'Saved.' : 'No changes'}
            </p>
            <div className="flex gap-2">
              <IButton disabled={!dirty || saving} onClick={() => setTicked(new Set(saved))}>
                Undo changes
              </IButton>
              <IButton variant="primary" disabled={!dirty} loading={saving} onClick={() => void submit()}>
                Save changes
              </IButton>
            </div>
          </div>
        </>
      )}
    </section>
  )
}
