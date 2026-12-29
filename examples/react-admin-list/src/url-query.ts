import type { ListQuery, Status } from './types'

const STATUSES: Status[] = ['active', 'invited', 'suspended']

export function readQuery(search: string): ListQuery {
  const params = new URLSearchParams(search)
  const status = params.get('status') as Status
  const page = Number(params.get('page'))
  return { q: params.get('q') ?? '', status: STATUSES.includes(status) ? status : '', page: Number.isInteger(page) && page > 0 ? page : 1 }
}

/** Writes the query over the current search string and keeps other parameters such as `lang`. */
export function writeQuery(search: string, query: ListQuery): string {
  const params = new URLSearchParams(search)
  const entries = { q: query.q, status: query.status, page: query.page > 1 ? String(query.page) : '' }
  for (const [key, value] of Object.entries(entries)) {
    if (value) params.set(key, value)
    else params.delete(key)
  }
  const text = params.toString()
  return text ? `?${text}` : ''
}
