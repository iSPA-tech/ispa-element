import { IAlert, IButton } from '@ispa-tech/element-react'

export function LoadError({ message, onRetry, className }: { message: string; onRetry: () => void; className?: string }) {
  return (
    <IAlert variant="danger" className={className} action={<IButton onClick={onRetry}>Retry</IButton>}>
      {message}
    </IAlert>
  )
}
