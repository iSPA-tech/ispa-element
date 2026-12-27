import { IAlert, IButton, IEmpty, ITable, ITag, type ITableColumn } from '@ispa-tech/element-react'
import { useEffect, useImperativeHandle, useLayoutEffect, useRef, type Ref } from 'react'
import { ClearIcon, EditIcon, RetryIcon } from '../icons'
import type { Messages } from '../locales/en'
import type { ListQuery, ListResult, Person, Status } from '../types'
import { useListRows } from './use-list-query'
import { useMediaQuery } from './use-media-query'
import { useRowFocus } from './use-row-focus'

export type RecordListHandle = { reload: () => void; focusRow: (id: string) => void }

const STATUS_COLORS: Record<Status, string> = { active: 'success', invited: 'processing', suspended: 'warning' }
const isFiltered = (query: ListQuery) => Boolean(query.q || query.status)

export function RecordList({
  query,
  pageSize,
  refreshKey,
  locale,
  roles,
  statuses,
  text,
  load,
  onLoaded,
  onPageChange,
  onClearFilters,
  onEdit,
  ref,
}: {
  query: ListQuery
  pageSize: number
  /** Change it to fetch the same query again without covering the rows, for example after a save. */
  refreshKey?: number
  locale: string
  roles: Messages['roles']
  statuses: Messages['statuses']
  text: Messages['list']
  load: (query: ListQuery, signal: AbortSignal) => Promise<ListResult>
  onLoaded: (total: number | null) => void
  /** `correction` marks a page that no longer exists, so the change is not one the person asked for. */
  onPageChange: (page: number, correction?: boolean) => void
  onClearFilters: () => void
  onEdit: (person: Person) => void
  ref?: Ref<RecordListHandle>
}) {
  const region = useRef<HTMLElement>(null)

  const { rows, total, loading, failed, shown, filtered, page, toPage, reload, refresh } = useListRows(query, {
    load,
    pageSize,
    isFiltered,
    onPageChange(next, correction) {
      // The rows are inert while the last page loads, so the focus waits on the list.
      if (correction && region.current?.contains(document.activeElement)) region.current.focus()
      onPageChange(next, correction)
    },
  })

  const refreshed = useRef(refreshKey)
  useLayoutEffect(() => {
    if (refreshed.current === refreshKey) return
    refreshed.current = refreshKey
    refresh()
  }, [refreshKey, refresh])

  // `null` while loading, and after a failure with no rows to count.
  const counted = loading || (failed && !rows.length) ? null : total
  useEffect(() => onLoaded(counted), [counted])

  const { opened, focusRow } = useRowFocus(region, rows)
  function edit(person: Person) {
    opened(person.id)
    onEdit(person)
  }

  useImperativeHandle(ref, () => ({ reload, focusRow: (id: string) => (loading ? region.current?.focus() : focusRow(id)) }))

  const date = new Intl.DateTimeFormat(locale, locale.startsWith('vi') ? { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' } : { dateStyle: 'medium', timeZone: 'UTC' })
  const formatDate = (iso: string) => date.format(new Date(`${iso}T00:00:00Z`))
  const tag = (status: Status) => <ITag color={STATUS_COLORS[status]}>{statuses[status]}</ITag>

  // ITable has no responsive columns, so the columns are chosen here. Below 768px (`md`) only Name and Actions
  // remain, and the name cell carries the other values.
  const md = useMediaQuery('(min-width: 48rem)')
  const lg = useMediaQuery('(min-width: 64rem)')
  const columns: Array<ITableColumn<Person>> = [
    {
      title: text.name,
      dataIndex: 'name',
      render: (_, person) => (
        <>
          <div className="font-medium wrap-anywhere">{person.name}</div>
          <div className="mt-1 text-ink-muted wrap-anywhere md:hidden">{person.email}</div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 md:hidden">
            {tag(person.status)}
            <span className="text-ink-muted">{roles[person.role]}</span>
          </div>
          <div className="mt-1 text-ink-muted lg:hidden">
            {text.joined}: {formatDate(person.joined)}
          </div>
        </>
      ),
    },
    ...(md
      ? ([
          { title: text.email, dataIndex: 'email', render: (_, person) => <span className="wrap-anywhere">{person.email}</span> },
          { title: text.role, dataIndex: 'role', render: (_, person) => roles[person.role] },
          { title: text.status, dataIndex: 'status', render: (_, person) => tag(person.status) },
        ] satisfies Array<ITableColumn<Person>>)
      : []),
    ...(lg ? ([{ title: text.joined, dataIndex: 'joined', render: (_, person) => <span className="whitespace-nowrap">{formatDate(person.joined)}</span> }] satisfies Array<ITableColumn<Person>>) : []),
    {
      key: 'actions',
      title: text.actions,
      align: 'right',
      render: (_, person) => (
        <IButton icon={EditIcon} aria-label={text.editName(person.name)} data-edit-id={person.id} onClick={() => edit(person)}>
          {text.edit}
        </IButton>
      ),
    },
  ]

  return (
    <section ref={region} aria-label={text.label} tabIndex={-1}>
      {failed && (
        <IAlert
          variant="danger"
          className="mb-3"
          action={
            <IButton icon={RetryIcon} data-test="retry" onClick={reload}>
              {text.retry}
            </IButton>
          }
        >
          {text.failed}
        </IAlert>
      )}

      {(!failed || rows.length > 0) && (
        <ITable<Person>
          columns={columns}
          dataSource={rows}
          rowKey="id"
          size="small"
          loading={loading}
          // One page needs no pager. ITable has no option for that.
          pagination={total > pageSize ? { current: page, pageSize, total, showSizeChanger: false } : false}
          onChange={(pagination) => toPage(pagination.current)}
          emptyText={
            loading ? (
              <div className="py-8">{text.loading}</div>
            ) : filtered ? (
              <IEmpty
                className="py-6 wrap-anywhere"
                title={text.noMatchTitle}
                description={text.noMatchDescription(shown.q)}
                action={
                  <IButton icon={ClearIcon} data-test="empty-clear" onClick={onClearFilters}>
                    {text.clear}
                  </IButton>
                }
              />
            ) : (
              <IEmpty className="py-6" title={text.noneTitle} description={text.noneDescription} />
            )
          }
        />
      )}
    </section>
  )
}
