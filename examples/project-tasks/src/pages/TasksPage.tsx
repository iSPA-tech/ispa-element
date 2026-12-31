import { IButton } from '@ispa-tech/element-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { PageHeader } from '../components/PageHeader'
import { TasksView } from '../components/TasksView'
import { ME } from '../data/seed'
import { PlusIcon } from '../icons'
import { useTitle } from '../use-title'

export function TasksPage() {
  const [params] = useSearchParams()
  const title = params.get('assignee') === ME ? 'My tasks' : 'Tasks'
  useTitle(title)
  const [adding, setAdding] = useState(false)
  return (
    <>
      <PageHeader title={title}>
        <IButton variant="primary" icon={PlusIcon} onClick={() => setAdding(true)}>
          Add task
        </IButton>
      </PageHeader>
      <TasksView adding={adding} onAdding={setAdding} />
    </>
  )
}
