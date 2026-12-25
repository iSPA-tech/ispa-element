import '@ispa-tech/element-css/card.css'
import '@ispa-tech/element-css/skeleton.css'
import { ICard } from '@ispa-tech/element-react'
import { useState } from 'react'

export default function CardBasic() {
  const [loading, setLoading] = useState(true)
  return (
    <div className="grid gap-6 p-6 sm:grid-cols-2">
      <ICard title="Delivery" extra={<a className="text-primary-ink underline" href="#delivery">Edit</a>} data-testid="card">
        <p className="text-sm">Ships in two days.</p>
      </ICard>
      <ICard size="small" title="Small card" extra="Plain extra" data-testid="card">
        <p className="text-sm">Tighter bar and body.</p>
      </ICard>
      <ICard bordered={false} className="shadow-sm" data-testid="card">
        <p className="text-sm">No title bar and no outline.</p>
      </ICard>
      <ICard title="Loading" loading={loading} data-testid="card">
        <p className="text-sm">Loaded content.</p>
      </ICard>
      <button className="self-start text-sm underline" type="button" onClick={() => setLoading(!loading)}>Toggle loading</button>
    </div>
  )
}
