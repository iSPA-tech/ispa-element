import { IAvatarGroup, IButton, IEmpty, IPagination, IProgress, ISelect, ISkeleton, ITable, ITag, type ITableColumn } from '@ispa-tech/element-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { api } from '../api'
import { LoadError } from '../components/LoadError'
import { ProjectStatusTag } from '../components/marks'
import { PageHeader } from '../components/PageHeader'
import { ProjectDialog } from '../components/ProjectDialog'
import { SearchInput } from '../components/SearchInput'
import { TablePanel } from '../components/TablePanel'
import { PAGE_SIZE, type ProjectRow, type ProjectSort } from '../data/api'
import { formatDay } from '../domain/dates'
import { PROJECT_STATUS_LABELS, PROJECT_STATUSES } from '../domain/types'
import { PlusIcon } from '../icons'
import { useFollowFocus } from '../keep-focus'
import { done } from '../notify'
import { useListQuery } from '../use-list-query'
import { useLoader } from '../use-loader'
import { useFullWidth, useTableWidth } from '../use-media'
import { useTitle } from '../use-title'

const DEFAULTS = { q: '', status: '', sort: 'due' }
const ALLOWED = { status: ['all', ...PROJECT_STATUSES], sort: ['name', '-name', 'due', '-due', 'progress', '-progress'] }
const STATUS_OPTIONS = [{ value: '', label: 'Not completed' }, ...PROJECT_STATUSES.map((value) => ({ value, label: PROJECT_STATUS_LABELS[value] })), { value: 'all', label: 'All projects' }]

export function ProjectsPage() {
  useTitle('Projects')
  const navigate = useNavigate()
  const wide = useTableWidth()
  const full = useFullWidth()
  const { query, apply } = useListQuery(DEFAULTS, ALLOWED)
  const { data, loading, failed, reload } = useLoader(JSON.stringify(query), () => api.projects({ ...query, sort: query.sort as ProjectSort }))
  useEffect(() => {
    if (!loading && data && !data.rows.length && data.total) apply({ page: Math.ceil(data.total / PAGE_SIZE) }, 'replace')
  }, [data, loading])

  const region = useRef<HTMLElement>(null)
  const follow = useFollowFocus(region, data)
  /** `undefined` is closed, `null` a new project. */
  const [editing, setEditing] = useState<string | null>()
  function saved(project: ProjectRow) {
    if (editing === null) done(`Added “${project.name}”`, { label: 'Open', onClick: () => void navigate(`/projects/${project.id}`) })
    else done('Project saved')
    setEditing(undefined)
    follow(project.id, 'edit')
    void reload({ quiet: true })
  }

  const progress = (p: ProjectRow) => (
    <span className="flex items-center gap-3">
      <IProgress className="w-24 shrink-0" size="small" showInfo={false} percent={p.percent} aria-label={`${p.name}: ${p.percent}% done`} />
      <span className="whitespace-nowrap tabular-nums">
        {p.done} of {p.total}
      </span>
    </span>
  )
  const edit = (p: ProjectRow) => (
    <IButton size="sm" variant={wide ? 'text' : 'default'} className="max-md:min-h-8" data-control="edit" aria-label={`Edit ${p.name}`} onClick={() => setEditing(p.id)}>
      Edit
    </IButton>
  )
  const late = (p: ProjectRow) =>
    p.late > 0 && (
      <Link to={`/projects/${p.id}?due=late`} aria-label={`${p.late} late in ${p.name}`}>
        <ITag color="error">{p.late} late</ITag>
      </Link>
    )
  const sorted = (key: string): ITableColumn<ProjectRow> => ({ key, sorter: true, sortOrder: query.sort === key ? 'ascend' : query.sort === `-${key}` ? 'descend' : null })
  const columns: Array<ITableColumn<ProjectRow>> = [
    {
      ...sorted('name'),
      title: 'Project',
      render: (_, p) => (
        <div data-record={p.id}>
          <span className="mr-2 text-sm text-ink-muted">{p.key}</span>
          <Link to={`/projects/${p.id}`} className="font-medium wrap-anywhere text-primary-ink hover:underline">
            {p.name}
          </Link>
          <p className="mt-0.5 text-sm text-ink-muted">Led by {p.lead}</p>
          {!wide && (
            <div className="mt-2 space-y-2 text-sm">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <ProjectStatusTag status={p.status} />
                <span>Due {formatDay(p.due)}</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {progress(p)}
                {late(p)}
                <span className="ml-auto">{edit(p)}</span>
              </div>
            </div>
          )}
        </div>
      ),
    },
    ...(wide
      ? ([
          { key: 'status', title: 'Status', render: (_, p) => <ProjectStatusTag status={p.status} /> },
          {
            ...sorted('progress'),
            title: 'Done',
            render: (_, p) => (
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {progress(p)}
                {late(p)}
              </span>
            ),
          },
          { ...sorted('due'), title: 'Due', render: (_, p) => <span className="whitespace-nowrap">{formatDay(p.due)}</span> },
          ...(full ? ([{ key: 'people', title: 'People', render: (_, p) => <IAvatarGroup size={28} max={4} items={p.people.map((name) => ({ name }))} label={`People in ${p.name}`} /> }] satisfies Array<ITableColumn<ProjectRow>>) : []),
          { key: 'actions', title: 'Actions', align: 'right', render: (_, p) => <span data-record={p.id}>{edit(p)}</span> },
        ] satisfies Array<ITableColumn<ProjectRow>>)
      : []),
  ]

  return (
    <>
      <PageHeader title="Projects">
        <IButton variant="primary" icon={PlusIcon} onClick={() => setEditing(null)}>
          Add project
        </IButton>
      </PageHeader>

      <div role="search" className="mt-6 grid gap-3 md:grid-cols-[1fr_12rem]">
        <SearchInput value={query.q} label="Search projects" placeholder="Name, key or lead" onSearch={(q) => apply({ q }, 'replace')} />
        <ISelect className="w-full" aria-label="Status" value={query.status} options={STATUS_OPTIONS} onChange={(status) => apply({ status })} />
      </div>
      <p className="mt-3 text-sm text-ink-muted" role="status" data-testid="count">
        {loading ? 'Loading projects' : data && !failed ? `${data.total} ${data.total === 1 ? 'project' : 'projects'}` : ''}
      </p>

      <section ref={region} aria-label="Project list" aria-busy={loading} tabIndex={-1} className="mt-3">
        {failed && <LoadError className="mb-3" message="The projects did not load." onRetry={() => void reload()} />}
        {!failed && (
          <TablePanel>
            <ITable<ProjectRow>
              columns={columns}
              dataSource={data?.rows ?? []}
              rowKey="id"
              size="small"
              loading={loading && Boolean(data?.rows.length)}
              pagination={false}
              onChange={(_page, _filters, { columnKey, order }) => apply({ sort: !order ? 'due' : order === 'ascend' ? columnKey : `-${columnKey}` })}
              emptyText={
                loading ? (
                  <ISkeleton className="py-3" lines={8} />
                ) : data?.all ? (
                  <IEmpty title="No matching projects" description="Change the search or the status." action={<IButton onClick={() => apply({ q: '', status: '' })}>Clear filters</IButton>} />
                ) : (
                  <IEmpty title="No projects yet" description="Add the first one with Add project. Tasks belong to a project." />
                )
              }
            />
          </TablePanel>
        )}
        {data && !failed && data.total > PAGE_SIZE && (
          <div className="mt-4 flex justify-end">
            <IPagination current={query.page} pageSize={PAGE_SIZE} total={data.total} showSizeChanger={false} onChange={(page) => apply({ page })} />
          </div>
        )}
      </section>

      {editing !== undefined && <ProjectDialog projectId={editing} onSaved={saved} onClose={() => setEditing(undefined)} />}
    </>
  )
}
