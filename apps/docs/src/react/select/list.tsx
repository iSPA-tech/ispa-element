import '@ispa-tech/element-css/button.css'
import '@ispa-tech/element-css/input.css'
import '@ispa-tech/element-css/select.css'
import { IButton, IInput, ISelect } from '@ispa-tech/element-react'
import { useState } from 'react'

const statuses = [
  { label: 'Bản nháp', value: 'draft' },
  { label: 'Chờ duyệt', value: 'review' },
  { label: 'Đã đăng', value: 'published' },
  { label: 'Lưu trữ', value: 'archived', disabled: true },
]
const cities = [
  { label: 'Miền Bắc', options: [{ value: 1, label: 'Hà Nội' }, { value: 2, label: 'Hải Phòng' }] },
  { label: 'Miền Nam', options: [{ value: 3, label: 'Cần Thơ' }, { value: 4, label: 'Sài Gòn' }] },
]
const dayOptions = [
  { label: 'Thứ hai', value: 'mon' },
  { label: 'Thứ ba', value: 'tue' },
  { label: 'Thứ tư', value: 'wed' },
  { label: 'Thứ năm', value: 'thu' },
]
const sizes = ['xs', 'sm', 'base', 'md', 'lg']

export default function SelectList() {
  const [status, setStatus] = useState<string | undefined>('review')
  const [city, setCity] = useState<number | undefined>(undefined)
  const [days, setDays] = useState<string[]>(['mon'])
  return (
    <div className="max-w-xl space-y-6 p-6">
      <section className="space-y-2" aria-labelledby="select-single">
        <h2 id="select-single" className="text-sm font-semibold">One value, with clear</h2>
        <div style={{ fontSize: 14, color: 'var(--color-ink)' }} data-gate-target>
          <ISelect value={status ?? null} onChange={setStatus} options={statuses} allowClear placeholder="Trạng thái" aria-label="Status" style={{ width: 224 }} data-testid="status" />
        </div>
        <p className="text-sm text-ink-muted" data-testid="status-value">{`Status: ${status ?? ''}`}</p>
      </section>

      <section className="space-y-2" aria-labelledby="select-search">
        <h2 id="select-search" className="text-sm font-semibold">Search, with options in groups</h2>
        <ISelect value={city ?? null} onChange={setCity} options={cities} showSearch placeholder="Chọn thành phố" aria-label="City" className="w-56" data-testid="city" />
        <p className="text-sm text-ink-muted" data-testid="city-value">{`City: ${city ?? ''}`}</p>
      </section>

      <section className="space-y-2" aria-labelledby="select-multiple">
        <h2 id="select-multiple" className="text-sm font-semibold">Several values</h2>
        <div style={{ fontSize: 14, color: 'var(--color-ink)' }} data-gate-target>
          <ISelect multiple value={days} onChange={setDays} options={dayOptions} placeholder="Ngày" aria-label="Days" style={{ width: 320 }} data-testid="days" />
        </div>
        <p className="text-sm text-ink-muted" data-testid="days-value">{`Days: ${days.join(', ')}`}</p>
      </section>

      <section className="space-y-2" aria-labelledby="select-states">
        <h2 id="select-states" className="text-sm font-semibold">States</h2>
        <div className="flex flex-wrap gap-2">
          <ISelect value="draft" options={statuses} disabled aria-label="Disabled" className="w-40" />
          <ISelect options={[]} loading placeholder="Đang tải" aria-label="Loading" className="w-40" />
          <ISelect value="draft" options={statuses} status="error" aria-label="With an error" className="w-40" />
        </div>
      </section>

      <section className="space-y-2" aria-labelledby="select-sizes">
        <h2 id="select-sizes" className="text-sm font-semibold">Sizes, level with an input and a button</h2>
        {sizes.map((size) => (
          <div key={size} className="flex items-center gap-2" data-row={size}>
            <ISelect value="draft" options={statuses} size={size} aria-label={`Select ${size}`} className="w-36" />
            <IInput value={size} readOnly size={size} aria-label={`Input ${size}`} className="w-28" />
            <IButton size={size}>Save</IButton>
          </div>
        ))}
      </section>
    </div>
  )
}
