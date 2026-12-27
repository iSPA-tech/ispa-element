import { IButton, IFormItem, IInput, ISelect } from '@ispa-tech/element-react'
import { useLayoutEffect, useState, type FormEvent } from 'react'
import { ClearIcon, SearchIcon } from '../icons'
import type { Messages } from '../locales/en'
import type { Filters, Status } from '../types'

export function FilterBar({
  value,
  count,
  statuses,
  text,
  onApply,
}: {
  value: Filters
  /** Number of results, or null while it is unknown. */
  count: number | null
  statuses: Messages['statuses']
  text: Messages['filter']
  onApply: (filters: Filters) => void
}) {
  // What the person is typing. It reaches the list only on Apply or Enter.
  const [q, setQ] = useState(value.q)
  const [status, setStatus] = useState<Filters['status']>(value.status)
  // One effect per value: a page change must not overwrite what is typed and not yet applied.
  useLayoutEffect(() => setQ(value.q), [value.q])
  useLayoutEffect(() => setStatus(value.status), [value.status])

  const options = [{ value: '', label: text.allStatuses }, ...(Object.keys(statuses) as Status[]).map((key) => ({ value: key, label: statuses[key] }))]

  function apply(event: FormEvent) {
    event.preventDefault()
    onApply({ q: q.trim(), status })
  }
  function clear() {
    setQ('')
    setStatus('')
    onApply({ q: '', status: '' })
  }

  return (
    <div>
      <form noValidate role="search" className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_14rem] lg:grid-cols-[minmax(0,1fr)_14rem_auto]" onSubmit={apply}>
        <IFormItem label={text.name} htmlFor="filter_q" className="mb-0">
          <IInput value={q} placeholder={text.namePlaceholder} autoComplete="off" onChange={(event) => setQ(event.target.value)} />
        </IFormItem>
        <IFormItem label={text.status} htmlFor="filter_status" className="mb-0">
          <ISelect value={status} options={options} className="w-full" onChange={(next) => setStatus((next ?? '') as Filters['status'])} />
        </IFormItem>
        <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-1">
          <IButton type="submit" variant="primary" icon={SearchIcon}>
            {text.apply}
          </IButton>
          <IButton icon={ClearIcon} data-test="clear" onClick={clear}>
            {text.clear}
          </IButton>
        </div>
      </form>
      <p className="mt-3 text-sm text-ink-muted" role="status" data-test="count">
        {count === null ? text.loading : text.results(count)}
      </p>
    </div>
  )
}
