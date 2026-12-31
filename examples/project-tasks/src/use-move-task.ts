import { useRef, useState } from 'react'
import { api } from './api'
import type { TaskRow } from './data/api'
import { STATUS_LABELS, type Status } from './domain/types'
import { clearMessage, done, problem } from './notify'

/**
 * Changes the status of tasks. A task that is on its way takes no second move; other tasks can move meanwhile. There is no
 * question before it, but the message after it takes it back. `changed` loads the screen again, also after a refusal: the row
 * may be out of date, and that can be why.
 */
export function useMoveTask(changed: (id: string) => void) {
  const [moving, setMoving] = useState<ReadonlySet<string>>(new Set())
  const now = useRef(new Set<string>())
  const latest = useRef(changed)
  latest.current = changed

  async function move(task: Pick<TaskRow, 'id' | 'ref' | 'status'>, status: Status, back = false) {
    if (now.current.has(task.id) || (task.status === status && !back)) return
    now.current.add(task.id)
    setMoving(new Set(now.current))
    clearMessage()
    try {
      const { before } = await api.moveTask(task.id, status)
      if (back) done(`${task.ref} is back in “${STATUS_LABELS[status]}”`)
      else done(`${task.ref} moved to “${STATUS_LABELS[status]}”`, { label: 'Undo', onClick: () => void move(task, before, true) })
    } catch (error) {
      problem(error)
    }
    now.current.delete(task.id)
    setMoving(new Set(now.current))
    latest.current(task.id)
  }
  return { moving, move }
}
