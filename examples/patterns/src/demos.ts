// What each pattern gets in the example. Vue and React patterns take the same props.
import { fake, people, request, type Person } from './fake'

let rows: Person[] = structuredClone(people)
const sleepy = <T>(name: string, args: unknown, answer: () => T) => request(name, args, answer)
const first = (n: number) => rows.slice(0, n)

/** Said above a demo, outside the pattern. */
export const notes: Record<string, string> = {
  'account-settings': 'Demo: there is no server and nothing is stored. The current password is “demo-password”.',
}

/** What a pattern that frames a page gets as its content: rows for a small table. */
export const content: Record<string, string[][]> = {
  'responsive-admin-page': people.slice(0, 8).map((p) => [p.name, p.status, p.joined]),
}

const demos: Record<string, { vue: string; react?: string; props: () => object[] }> = {
  'create-edit-dialog': {
    vue: 'PeopleEditor.vue',
    react: 'PeopleEditor.tsx',
    props: () => [
      {
        // The list of the people of example.test: a record that gets another address leaves it.
        list: () => sleepy('list', null, () => rows.filter((p) => p.email.endsWith('@example.test')).slice(0, 4)),
        load: (id: number) => sleepy('load', id, () => rows.find((p) => p.id === id)!),
        save: (person: Person) => {
          if (person.email.startsWith('taken@')) fake.fail.save = { errors: { email: ['This email is already used.'], plan: ['Your plan is full.'] } }
          return sleepy('save', person, () => {
            if (person.id) rows = rows.map((p) => (p.id === person.id ? { ...p, ...person } : p))
            else rows = [{ ...person, id: rows.length + 100, status: 'invited', joined: '2026-12-01' }, ...rows]
          })
        },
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
  'file-upload': {
    vue: 'FileUploadList.vue',
    react: 'FileUploadList.tsx',
    // Nothing leaves the browser: the fake counts to 100. `?upload=address` uses the upload of the pattern itself.
    props: () => [
      new URLSearchParams(location.search).has('upload')
        ? { action: '/upload' }
        : {
            send: async (file: File, progress: (percent: number) => void, signal: AbortSignal) => {
              await sleepy('upload', file.name, () => null)
              for (let percent = 25; percent <= 100 && !signal.aborted; percent += 25) {
                progress(percent)
                await new Promise((resolve) => setTimeout(resolve, 60))
              }
            },
          },
    ],
  },
  'editable-cell': {
    vue: 'EditableTable.vue',
    react: 'EditableTable.tsx',
    props: () => [
      {
        // As a server does, the answer holds what was there when it was asked.
        list: () => {
          const asked = first(3)
          return sleepy('list', null, () => asked)
        },
        save: (id: number, name: string) =>
          sleepy('save', { id, name }, () => {
            rows = rows.map((p) => (p.id === id ? { ...p, name } : p))
          }),
      },
    ],
  },
  'cascading-select': {
    vue: 'CountryCity.vue',
    react: 'CountryCity.tsx',
    props: () => [
      {
        countries: () => sleepy('countries', null, () => [{ value: 'vn', label: 'Vietnam' }, { value: 'jp', label: 'Japan' }]),
        cities: (country: string) =>
          sleepy('cities', country, () =>
            (country === 'vn' ? ['Hanoi', 'Da Nang'] : ['Osaka', 'Kyoto']).map((label) => ({ value: label.toLowerCase(), label })),
          ),
      },
    ],
  },
  'multi-step-form': {
    vue: 'SignupWizard.vue',
    react: 'SignupWizard.tsx',
    props: () => [{ submit: (values: object) => sleepy('submit', values, () => null) }],
  },
  'unsaved-changes': {
    vue: 'ProfilePage.vue',
    react: 'ProfilePage.tsx',
    props: () => [
      {
        initial: { name: 'Ada Sample', about: '' },
        save: (values: object) => sleepy('save', values, () => null),
        leave: () => void fake.calls.push({ name: 'leave', args: null }),
      },
    ],
  },
  'audit-history': {
    vue: 'AuditHistory.vue',
    react: 'AuditHistory.tsx',
    props: () => [
      {
        load: (cursor: string | null) =>
          sleepy('history', cursor, () => {
            if (new URLSearchParams(location.search).has('none')) return { entries: [], next: null }
            const from = Number(cursor ?? 0)
            return { entries: history.slice(from, from + 3), next: from + 3 < history.length ? String(from + 3) : null }
          }),
      },
    ],
  },
  'dashboard-statistics': {
    vue: 'DashboardFigures.vue',
    react: 'DashboardFigures.tsx',
    props: () => [
      {
        figures: [
          ['all', 'People', '', 47],
          ['invited', 'Waiting for an answer', 'status=invited', 16],
          ['blocked', 'Blocked accounts', 'status=blocked', 15],
          ['new', 'Joined this month', 'joined=month', 4],
        ].map(([key, label, query, count]) => ({
          key,
          label,
          href: `#/people?${query}`,
          load: () => sleepy(`figure-${key}`, null, () => count),
        })),
      },
    ],
  },
  'permissions-matrix': {
    vue: 'PermissionMatrix.vue',
    react: 'PermissionMatrix.tsx',
    props: () => [
      {
        load: () =>
          sleepy('matrix', null, () => ({
            roles: [{ id: 'editor', label: 'Editor' }, { id: 'viewer', label: 'Viewer' }],
            groups: [
              { label: 'Articles', permissions: [{ id: 'a.view', label: 'View' }, { id: 'a.publish', label: 'Publish' }] },
              { label: 'People', permissions: [{ id: 'p.view', label: 'View' }, { id: 'p.invite', label: 'Invite' }] },
            ],
            granted: { editor: ['a.view', 'a.publish', 'p.view'], viewer: ['a.view'] },
          })),
        save: (changes: object) => sleepy('save', changes, () => null),
      },
    ],
  },
  'responsive-admin-page': {
    vue: 'AdminPage.vue',
    react: 'AdminPage.tsx',
    props: () => [
      {
        items: [['Overview'], ['People', 'New person', 'Export'], ['Settings', 'Save changes']].map(([label, ...actions]) => ({
          key: label!.toLowerCase(),
          label: label!,
          href: `#/${label!.toLowerCase()}`,
          actions,
        })),
        start: 'overview',
      },
    ],
  },
  'form-array': {
    vue: 'GuestList.vue',
    react: 'GuestList.tsx',
    props: () => [{ initial: [{ name: 'Ada Sample' }, { name: 'Briar Sample' }], save: (values: object) => sleepy('save', values, () => null) }],
  },
  'date-validation': {
    vue: 'BookingDates.vue',
    // `?past` opens a saved record whose days have passed.
    props: () => [
      {
        initial: new URLSearchParams(location.search).has('past') ? { delivery: '2026-01-05', stay: ['2026-01-05', '2026-01-08'] } : undefined,
        save: (values: object) => sleepy('save', values, () => null),
      },
    ],
  },
  // `&file=TableOrCards` shows the other one.
  'responsive-table': {
    vue: 'ScrollTable.vue',
    react: 'ScrollTable.tsx',
    props: () => [
      {
        rows: new URLSearchParams(location.search).has('none') ? [] : first(5).map((p, i) => (i === 2 ? longPerson : p)),
        edit: (person: Person) => void fake.calls.push({ name: 'edit', args: person.id }),
      },
    ],
  },
  'activity-list': {
    vue: 'ActivityOverview.vue',
    react: 'ActivityOverview.tsx',
    props: () => [
      {
        load: (range: { from: string | null; to: string | null }) =>
          sleepy('activity', range, () => activity.filter((e) => (!range.from || e.at.slice(0, 10) >= range.from) && (!range.to || e.at.slice(0, 10) <= range.to))),
      },
    ],
  },
  'account-settings': {
    vue: 'AccountSettings.vue',
    react: 'AccountSettings.tsx',
    props: () => [
      {
        load: () => sleepy('load', null, () => ({ name: 'Ada Sample', email: 'ada@example.test', language: 'en', digest: true })),
        saveProfile: (values: { email: string }) => {
          if (values.email.startsWith('taken@')) fake.fail.profile = { errors: { email: ['This email is already used.'] } }
          return sleepy('profile', values, () => null)
        },
        savePreferences: (values: object) => sleepy('preferences', values, () => null),
        // The fake server knows one password and keeps nothing.
        changePassword: (values: { current_password: string }) => {
          if (values.current_password !== 'demo-password') fake.fail.password = { errors: { current_password: ['This is not your current password.'] } }
          return sleepy('password', values, () => null)
        },
      },
    ],
  },
  'background-progress': {
    vue: 'ExportJob.vue',
    react: 'ExportJob.tsx',
    // The job lives in storage, as on a server: it goes on while the page is closed. `?job=800` makes it take 800 ms.
    props: () => {
      const length = Number(new URLSearchParams(location.search).get('job') ?? 12_000)
      const read = () => JSON.parse(localStorage.getItem('fake-job') ?? 'null') as { id: string; at: number; cancelled?: boolean } | null
      return [
        {
          interval: 250,
          start: () =>
            sleepy('start', null, () => {
              const job = { id: `job-${Date.now()}`, at: Date.now() }
              localStorage.setItem('fake-job', JSON.stringify(job))
              return { id: job.id }
            }),
          status: (id: string) =>
            sleepy('status', id, () => {
              const job = read()
              if (job?.id !== id) return null
              const percent = Math.min(100, Math.floor(((Date.now() - job.at) / length) * 100))
              if (job.cancelled) return { state: 'cancelled', percent }
              return percent < 100 ? { state: 'running', percent } : { state: 'done', percent, url: '#/people.csv' }
            }),
          cancel: (id: string) => sleepy('cancel', id, () => localStorage.setItem('fake-job', JSON.stringify({ ...read(), cancelled: true }))),
        },
      ]
    },
  },
  'no-access-and-error': {
    vue: 'ErrorState.vue',
    react: 'ErrorState.tsx',
    // `?status=404` and `?status=500` show the other two.
    props: () => {
      const status = Number(new URLSearchParams(location.search).get('status') ?? 403)
      return [{ status, home: '#/', ...(status === 500 && { reference: 'req-7f3a9c', retry: () => sleepy('retry', null, () => null) }) }]
    },
  },
  'retry-operation': {
    vue: 'SendQueue.vue',
    react: 'SendQueue.tsx',
    props: () => {
      // The first attempt on the second invoice fails, so that there is something to repeat.
      let refused = false
      return [
        {
          load: () => sleepy('load', null, () => ['Ada Sample', 'Briar Sample', 'Cedar Sample', 'Dune Sample'].map((name, i) => ({ id: `INV-${1041 + i}`, label: `INV-${1041 + i}`, detail: name }))),
          send: (id: string, key: string) => {
            if (id === 'INV-1042' && !refused) {
              refused = true
              fake.fail.send = { message: 'The mail server did not answer.' }
            }
            return sleepy('send', { id, key }, () => null)
          },
        },
      ]
    },
  },
  'record-detail': {
    vue: 'PeopleRecords.vue',
    react: 'PeopleRecords.tsx',
    props: () => [
      {
        list: () => sleepy('list', null, () => first(3)),
        save: (person: Person) => sleepy('save', person, () => null),
        remove: (id: number) => sleepy('remove', id, () => null),
      },
    ],
  },
}

/** Invented work of the last week, at noon UTC. */
const activity = [
  ['18', 'Ada Sample', 'invited Glen Sample'],
  ['18', 'Briar Sample', 'changed the role of Elm Sample'],
  ['19', 'Ada Sample', 'archived 3 records'],
  ['21', 'Cedar Sample', 'exported the list of people'],
  ['21', 'Ada Sample', 'edited Fern Sample'],
  ['21', 'Briar Sample', 'edited Heath Sample'],
  ['21', 'Cedar Sample', 'blocked an account'],
  ['22', 'Ada Sample', 'created a record for Dune Sample'],
].map(([day, who, action], i) => ({ id: i + 1, at: `2026-12-${day}T12:${String(10 + i)}:00Z`, who: who!, action: action! }))

/** A name and an address that do not fit in a column. */
const longPerson: Person = { ...people[2]!, name: 'Cedar Sample-Featherstonehaugh', email: 'cedar.sample-featherstonehaugh.of.the.northern.valleys@example.test' }

/** Newest first, at noon UTC so that the local day is the same in most time zones. */
const history = [20, 20, 19, 19, 18].map((dayOfMonth, i) => ({
  id: 100 - i,
  at: `2026-12-${dayOfMonth}T1${2 - (i % 2)}:00:00Z`,
  who: i % 2 ? 'Briar Sample' : 'Ada Sample',
  action: i === 4 ? 'created the record' : 'edited the record',
  changes: i === 4 ? [] : [{ field: 'Status', before: 'invited', after: 'active' }, ...(i === 0 ? [{ field: 'Note', before: '', after: `Checked ${i + 1}` }] : [])],
}))

export function demo(adapter: 'vue' | 'react') {
  const id = new URLSearchParams(location.search).get('pattern') ?? ''
  const found = demos[id]
  const other = new URLSearchParams(location.search).get('file')
  const file = other ? `${other}.${adapter === 'vue' ? 'vue' : 'tsx'}` : found?.[adapter]
  if (!file) throw new Error(`no ${adapter} demo for "${id}"`)
  return { note: notes[id], rows: content[id], file: `../../../agent-skills/shared/patterns/${id}/${adapter}/${file}`, props: found.props() }
}
