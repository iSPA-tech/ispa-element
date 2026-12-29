import { IButton, IResult } from '@ispa-tech/element-react'
import { useNavigate } from 'react-router'
import { useTitle } from '../use-title'

export function NotFoundPage() {
  const navigate = useNavigate()
  useTitle('Page not found')
  return (
    <>
      <h1 className="sr-only">Page not found</h1>
      <IResult
        status="404"
        title="Page not found"
        subTitle="There is nothing at this address."
        extra={
          <IButton variant="primary" onClick={() => void navigate('/')}>
            Back to the dashboard
          </IButton>
        }
      />
    </>
  )
}
