import { ICard, ISkeleton } from '@ispa-tech/element-react'

/** The shape of the page of one record while it loads, so that little moves when it arrives. Only one block says "Loading". */
export const RecordLoading = () => (
  <div className="mt-2 space-y-6">
    <ISkeleton className="max-w-64 pt-2" lines={1} />
    <ICard>
      <ISkeleton lines={3} role="presentation" aria-hidden="true" />
    </ICard>
    <ICard>
      <ISkeleton lines={6} role="presentation" aria-hidden="true" />
    </ICard>
  </div>
)
