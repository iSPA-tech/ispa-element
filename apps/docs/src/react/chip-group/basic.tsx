import '@ispa-tech/element-css/chip-group.css'
import '@ispa-tech/element-css/chip-group-item.css'
import { IChipGroup, type IChipValue } from '@ispa-tech/element-react'
import { useState } from 'react'

const place = [
  { value: 'church', label: 'Church', count: 12 },
  { value: 'shrine', label: 'Shrine', count: 4 },
  { value: 'chapel', label: 'Chapel' },
  { value: 'cathedral', label: 'Cathedral', disabled: true },
]
const order = [
  { value: 'near', label: 'Near me' },
  { value: 'name', label: 'Name A-Z' },
]
const bar = Array.from({ length: 10 }, (_, i) => ({ value: i, label: `Deanery ${i + 1}` }))

export default function ChipGroupBasic() {
  const [types, setTypes] = useState<IChipValue[]>(['church'])
  const [sort, setSort] = useState<IChipValue>('near')

  return (
    <div className="max-w-xl space-y-6 p-6">
      <form method="get" action="/search" className="space-y-4" onSubmit={(event) => event.preventDefault()}>
        <IChipGroup value={types} onChange={(value) => setTypes(value as IChipValue[])} name="type" label="Type of place" multiple options={place} data-gate-target />
        <IChipGroup value={sort} onChange={(value) => setSort(value as IChipValue)} name="sort" label="Sort by" size="sm" options={order} data-gate-target />
        <button type="submit" className="min-h-11 rounded-md bg-primary px-4 text-sm text-on-primary">Filter</button>
      </form>
      <IChipGroup label="Deanery" hideLabel wrap={false} options={bar} value={0} data-gate-target />
      <p className="text-sm text-ink" data-testid="out">{`${types.join(',')} | ${sort}`}</p>
    </div>
  )
}
