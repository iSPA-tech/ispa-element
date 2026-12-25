import '@ispa-tech/element-css/descriptions.css'
import { IDescriptions } from '@ispa-tech/element-react'

const person = [
  { label: 'Name', value: 'Nguyen Van Linh' },
  { label: 'City', value: 'Hue' },
  { label: 'Phone', value: '0905 000 111' },
  { label: 'Address', value: '12 Le Loi, Phu Hoi ward, Hue city', span: 2 },
  { label: 'Status', value: 'Active' },
]
const plan = [
  { label: 'Plan', value: 'Pro' },
  { label: 'Seats', value: '10' },
  { label: 'Notes', value: 'Billed yearly. The invoice is sent to the owner on the first of the month.', span: 2 },
]

export default function DescriptionsBasic() {
  return (
    <div className="space-y-8 p-6">
      <section className="space-y-2" aria-labelledby="descriptions-plain">
        <h2 id="descriptions-plain" className="text-sm font-semibold">Plain, responsive columns</h2>
        <IDescriptions column={{ xs: 1, sm: 2, lg: 3 }} items={person} data-gate-target />
      </section>

      <section className="space-y-2" aria-labelledby="descriptions-bordered">
        <h2 id="descriptions-bordered" className="text-sm font-semibold">Bordered, small</h2>
        <IDescriptions bordered size="small" column={2} items={plan} data-gate-target />
      </section>
    </div>
  )
}
