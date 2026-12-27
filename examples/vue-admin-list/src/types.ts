export type Role = 'admin' | 'editor' | 'viewer'
export type Status = 'active' | 'invited' | 'suspended'

export type Person = {
  id: string
  name: string
  email: string
  role: Role
  status: Status
  /** ISO date, YYYY-MM-DD. */
  joined: string
}

export type Filters = { q: string; status: Status | '' }
export type ListQuery = Filters & { page: number }
export type ListResult = { rows: Person[]; total: number }

/** A save rejected for particular fields. Each value is an error code that the UI translates. */
export class FieldError extends Error {
  fields: Partial<Record<keyof Person, string>>
  constructor(fields: Partial<Record<keyof Person, string>>) {
    super('Invalid fields')
    this.fields = fields
  }
}
