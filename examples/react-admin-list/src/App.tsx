import { IAlert, IButton, ISelect } from '@ispa-tech/element-react'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { EditForm } from './blocks/EditForm'
import { FilterBar } from './blocks/FilterBar'
import { RecordList, type RecordListHandle } from './blocks/RecordList'
import { historySource, type UrlSource } from './blocks/url-source'
import { useUrlQuery } from './blocks/use-list-query'
import { matches, PAGE_SIZE, type FakeApi, type SimulateMode } from './fake-api'
import { RetryIcon } from './icons'
import type { Messages } from './locales/en'
import type { ListQuery, Person } from './types'
import { readQuery, writeQuery } from './url-query'

const URL_QUERY = { read: readQuery, write: writeQuery, cleared: { q: '', status: '' } as const }

/** `source` is where the query lives; an app with a router gives its own (see `routed/`). */
export function App({ api, messages, source = historySource }: { api: FakeApi; messages: Messages; source?: UrlSource }) {
  const { query, apply, clear, setPage, correctPage } = useUrlQuery<ListQuery>({ ...URL_QUERY, source })
  const changePage = (page: number, correction?: boolean) => (correction ? correctPage(page) : setPage(page))

  const [count, setCount] = useState<number | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const list = useRef<RecordListHandle>(null)

  const [editingId, setEditingId] = useState<string | null>(null)
  /** The row to return the focus to when the dialog closes. */
  const openedFrom = useRef('')
  function edit(person: Person) {
    openedFrom.current = person.id
    setEditingId(person.id)
  }

  // The package has no toast, so a saved change is reported by an alert that goes away by itself.
  const [notice, setNotice] = useState<{ text: string; seconds: number } | null>(null)
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), notice.seconds * 1000)
    return () => clearTimeout(timer)
  }, [notice])

  function saved(person: Person) {
    setEditingId(null)
    setRefreshKey((key) => key + 1)
    // With a real backend, take this from the save response instead of checking it here.
    setNotice(matches(person, query) ? { text: messages.edit.saved, seconds: 3 } : { text: messages.edit.savedHidden, seconds: 6 })
  }

  // Simulate control.
  const mode = useSyncExternalStore(api.mode.subscribe, () => api.mode.value)
  const modeOptions = (Object.keys(messages.simulate.modes) as SimulateMode[]).map((value) => ({ value, label: messages.simulate.modes[value] }))
  function setMode(next: SimulateMode) {
    const wasEmpty = mode === 'empty'
    api.mode.value = next
    if (next === 'empty' || wasEmpty) list.current?.reload()
  }

  const otherLanguage = new URLSearchParams(writeQuery(source.read(), query))
  if (otherLanguage.get('lang') === 'vi') otherLanguage.delete('lang')
  else otherLanguage.set('lang', 'vi')

  return (
    <main className="mx-auto max-w-6xl space-y-4 p-3 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">{messages.title}</h1>
        <IButton variant="link" href={`?${otherLanguage}`}>
          {messages.otherLanguage}
        </IButton>
      </header>

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-border-strong p-3 text-sm">
        <span className="font-medium" aria-hidden="true">
          {messages.simulate.label}
        </span>
        <ISelect<SimulateMode> className="w-60 max-w-full" aria-label={messages.simulate.label} value={mode} options={modeOptions} onChange={(next) => next && setMode(next)} />
        <IButton icon={RetryIcon} data-test="reload" onClick={() => list.current?.reload()}>
          {messages.simulate.reload}
        </IButton>
      </div>

      <div className="rounded-lg bg-surface p-3 sm:p-4">
        <FilterBar value={query} count={count} statuses={messages.statuses} text={messages.filter} onApply={apply} />
      </div>

      <div className="rounded-lg bg-surface p-2 sm:p-4">
        <RecordList
          ref={list}
          query={query}
          pageSize={PAGE_SIZE}
          refreshKey={refreshKey}
          locale={messages.locale}
          roles={messages.roles}
          statuses={messages.statuses}
          text={messages.list}
          load={api.list}
          onLoaded={setCount}
          onPageChange={changePage}
          onClearFilters={clear}
          onEdit={edit}
        />
      </div>

      <EditForm
        recordId={editingId}
        roles={messages.roles}
        statuses={messages.statuses}
        text={messages.edit}
        load={api.get}
        save={api.save}
        onClose={() => setEditingId(null)}
        onSaved={saved}
        onAfterClose={() => list.current?.focusRow(openedFrom.current)}
      />

      {/* The live region stays in the page, so that a new message is announced. */}
      <div role="status" className="fixed inset-x-3 top-3 z-50 mx-auto max-w-md">
        {notice && (
          <IAlert variant="success" role="none" dismissible onDismiss={() => setNotice(null)}>
            {notice.text}
          </IAlert>
        )}
      </div>
    </main>
  )
}
