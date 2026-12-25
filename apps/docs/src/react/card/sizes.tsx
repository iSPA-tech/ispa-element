import '@ispa-tech/element-css/card.css'
import '@ispa-tech/element-css/skeleton.css'
import { ICard } from '@ispa-tech/element-react'

// The content takes the font size of the page, which is another one under the host theme, so it is set here.
const style = { width: 320, fontSize: 14, lineHeight: '20px' }

export default function CardSizes() {
  return (
    <div className="space-y-6 p-6">
      <ICard title="Delivery" extra="Edit" data-gate-target style={style}>Ships in two days.</ICard>
      <ICard size="small" title="Small card" extra="Plain extra" data-gate-target style={style}>Tighter bar and body.</ICard>
      <ICard title="Loading" loading data-gate-target style={style} />
    </div>
  )
}
