import '@ispa-tech/element-css/chip-group.css'
import '@ispa-tech/element-css/chip-group-item.css'
import { IChipGroup, type IChipValue } from '@ispa-tech/element-react'
import { useState } from 'react'

const place = [
  { value: 'church', label: 'Nhà thờ', count: 12 },
  { value: 'shrine', label: 'Đài Đức Mẹ', count: 4 },
  { value: 'chapel', label: 'Nhà nguyện' },
  { value: 'cathedral', label: 'Nhà thờ chính tòa', disabled: true },
]
const order = [
  { value: 'near', label: 'Gần tôi' },
  { value: 'name', label: 'Tên A-Z' },
]
const bar = Array.from({ length: 10 }, (_, i) => ({ value: i, label: `Giáo hạt ${i + 1}` }))

export default function ChipGroupBasic() {
  const [types, setTypes] = useState<IChipValue[]>(['church'])
  const [sort, setSort] = useState<IChipValue>('near')

  return (
    <div className="max-w-xl space-y-6 p-6">
      <form method="get" action="/search" className="space-y-4" onSubmit={(event) => event.preventDefault()}>
        <IChipGroup value={types} onChange={(value) => setTypes(value as IChipValue[])} name="type" label="Loại địa điểm" multiple options={place} data-gate-target />
        <IChipGroup value={sort} onChange={(value) => setSort(value as IChipValue)} name="sort" label="Sắp xếp" size="sm" options={order} data-gate-target />
        <button type="submit" className="min-h-11 rounded-md bg-primary px-4 text-sm text-on-primary">Lọc</button>
      </form>
      <IChipGroup label="Giáo hạt" hideLabel wrap={false} options={bar} value={0} data-gate-target />
      <p className="text-sm text-ink" data-testid="out">{`${types.join(',')} | ${sort}`}</p>
    </div>
  )
}
