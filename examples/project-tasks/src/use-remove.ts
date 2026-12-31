import { api } from './api'
import type { ProjectRow, TaskRow } from './data/api'
import { clearMessage, done, problem } from './notify'
import { useQuestion } from './use-question'

/** Asks, deletes and tells. When the server refuses, the question stays open for another try. `removed` runs when it has closed. */
function useRemove() {
  const ask = useQuestion()
  return (what: { title: string; content: string; confirmText?: string; run: () => Promise<unknown>; told: string; removed: () => void }) => {
    let deleted = false
    ask({
      title: what.title,
      content: what.content,
      confirmText: what.confirmText,
      okText: 'Delete',
      okType: 'danger',
      onOk: async () => {
        clearMessage()
        try {
          await what.run()
        } catch (error) {
          problem(error)
          throw error
        }
        deleted = true
      },
      afterClose: () => {
        if (!deleted) return
        what.removed()
        // After the screen has changed, which clears what was said on the last one.
        setTimeout(() => done(what.told))
      },
    })
  }
}

export function useRemoveTask(removed: () => void) {
  const remove = useRemove()
  return (task: TaskRow) => remove({ title: `Delete ${task.ref}?`, content: `“${task.title}” is deleted for everyone. This cannot be undone.`, run: () => api.removeTask(task.id), told: `${task.ref} deleted`, removed })
}

export function useRemoveProject(removed: () => void) {
  const remove = useRemove()
  return (project: ProjectRow) =>
    remove({
      title: `Delete “${project.name}”?`,
      content: project.total ? `Its ${project.total} ${project.total === 1 ? 'task is' : 'tasks are'} deleted with it. This cannot be undone.` : 'It has no tasks. This cannot be undone.',
      // One wrong press must not take the work of weeks.
      confirmText: project.total ? project.key : undefined,
      run: () => api.removeProject(project.id, project.total),
      told: `“${project.name}” deleted`,
      removed,
    })
}
