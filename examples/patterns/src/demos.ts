// What each pattern gets in the example. Vue and React patterns take the same props.
import { fake, people, request, type Person } from './fake'

let rows: Person[] = structuredClone(people)
const sleepy = <T>(name: string, args: unknown, answer: () => T) => request(name, args, answer)
const first = (n: number) => rows.slice(0, n)

const demos: Record<string, { vue: string; react?: string; props: () => object[] }> = {
  'create-edit-dialog': {
    vue: 'PeopleEditor.vue',
    react: 'PeopleEditor.tsx',
    props: () => [
      {
        list: () => sleepy('list', null, () => first(4)),
        load: (id: number) => sleepy('load', id, () => rows.find((p) => p.id === id)!),
        save: (person: Person) =>
          sleepy('save', person, () => {
            if (person.id) rows = rows.map((p) => (p.id === person.id ? { ...p, ...person } : p))
            else rows = [{ ...person, id: rows.length + 100, status: 'invited', joined: '2026-12-01' }, ...rows]
          }),
      },
    ],
  },
  'search-filters-url': {
    vue: 'FilteredList.vue',
    react: 'FilteredList.tsx',
    props: () => [
      {
        search: (query: { q: string; status: string }) =>
          sleepy('search', query, () =>
            rows.filter((p) => p.name.toLowerCase().includes(query.q.toLowerCase()) && (!query.status || p.status === query.status)).slice(0, 6),
          ),
      },
    ],
  },
  'server-pagination': {
    vue: 'PagedTable.vue',
    react: 'PagedTable.tsx',
    props: () => [
      {
        load: (q: { page: number; pageSize: number }) =>
          sleepy('page', q, () => ({ rows: rows.slice((q.page - 1) * q.pageSize, q.page * q.pageSize), total: rows.length })),
      },
    ],
  },
  'confirm-delete': {
    vue: 'DeletableList.vue',
    react: 'DeletableList.tsx',
    props: () => [{ list: () => sleepy('list', null, () => first(4)), remove: (id: number) => sleepy('remove', id, () => null) }],
  },
  'remote-select': {
    vue: 'RemoteSelect.vue',
    react: 'RemoteSelect.tsx',
    props: () => [
      {
        search: (term: string) =>
          sleepy('search', term, () =>
            rows
              .filter((p) => p.name.toLowerCase().includes(term.toLowerCase()))
              .slice(0, 5)
              .map((p) => ({ value: p.id, label: p.name })),
          ),
      },
    ],
  },
  'bulk-selection': {
    vue: 'BulkTable.vue',
    react: 'BulkTable.tsx',
    props: () => [{ list: () => sleepy('list', null, () => first(5)), archive: (ids: number[]) => sleepy('archive', ids, () => null) }],
  },
  'server-errors': {
    vue: 'ServerErrorForm.vue',
    react: 'ServerErrorForm.tsx',
    props: () => [
      {
        save: (values: { email: string }) => {
          if (values.email === 'taken@example.test')
            fake.fail.save = { message: 'The given data was invalid.', errors: { email: ['This email is already used.'], plan: ['Your plan is full.'] } }
          return sleepy('save', values, () => null)
        },
      },
    ],
  },
  'list-states': {
    vue: 'ListStates.vue',
    react: 'ListStates.tsx',
    props: () => [{ load: () => sleepy('load', null, () => (new URLSearchParams(location.search).has('none') ? [] : first(4))) }],
  },
  'status-badge': {
    vue: 'StatusBadge.vue',
    react: 'StatusBadge.tsx',
    props: () => ['active', 'invited', 'blocked', 'archived', ''].map((status) => ({ status })),
  },
  login: {
    vue: 'LoginForm.vue',
    react: 'LoginForm.tsx',
    props: () => [{ login: (credentials: object) => sleepy('login', credentials, () => null) }],
  },
  'date-range-filter': {
    vue: 'DateRangeFilter.vue',
    react: 'DateRangeFilter.tsx',
    props: () => [
      {
        load: (range: { from: string | null; to: string | null }) =>
          sleepy('range', range, () => rows.filter((p) => (!range.from || p.joined >= range.from) && (!range.to || p.joined <= range.to)).slice(0, 6)),
      },
    ],
  },
  'file-upload': { vue: 'FileUploadList.vue', props: () => [{ action: '/upload' }] },
}

export function demo(adapter: 'vue' | 'react') {
  const id = new URLSearchParams(location.search).get('pattern') ?? ''
  const found = demos[id]
  const file = found?.[adapter]
  if (!file) throw new Error(`no ${adapter} demo for "${id}"`)
  return { file: `../../../agent-skills/shared/patterns/${id}/${adapter}/${file}`, props: found.props() }
}
