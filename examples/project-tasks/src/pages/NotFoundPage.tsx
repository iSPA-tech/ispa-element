import { IButton } from '@ispa-tech/element-react'
import { useNavigate } from 'react-router'
import { PageHeader } from '../components/PageHeader'
import { useTitle } from '../use-title'

/** An address that leads nowhere, or a record that is gone. The title is the level 1 heading, which `IResult` cannot be. */
export function NotFoundPage({ title = 'Page not found', note = 'No screen has this address.', back = '/', label = 'Back to the overview' }) {
  const navigate = useNavigate()
  useTitle(title)
  return (
    <PageHeader title={title} note={note}>
      <IButton variant="primary" onClick={() => void navigate(back)}>
        {label}
      </IButton>
    </PageHeader>
  )
}
