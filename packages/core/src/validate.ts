import Schema, { type RuleItem } from 'async-validator'

// async-validator prints every failed rule to the console outside production; a form error is not a bug.
;(Schema as unknown as { warning: () => void }).warning = () => {}

/** One part of a field name: an object key or an array index. */
export type NameSegment = string | number
/** A field name as ant-design takes it: `'title'`, `0`, or a path `['address', 'city']`. */
export type NamePath = NameSegment | NameSegment[]

/**
 * A validation rule in ant-design's shape, which is async-validator's rule with `trigger` and `warningOnly` added.
 * `validator(rule, value, callback)` may call the callback or return a promise; a rejected promise's reason (a
 * string or an Error) is the message.
 */
export type FormRule = Omit<RuleItem, 'validator' | 'message'> & {
  message?: string
  trigger?: string | string[]
  warningOnly?: boolean
  validator?: (rule: FormRule, value: unknown, callback: (error?: string | Error) => void) => unknown
}

export type ValidateMessages = { required?: string; default?: string }

export type RuleResult = { errors: string[]; warnings: string[] }

export const toNamePath = (name: NamePath | undefined | null): NameSegment[] =>
  name === undefined || name === null || name === '' ? [] : Array.isArray(name) ? [...name] : [name]

/** The key a name path is stored under: segments joined with a dot, as ant-design keys its fields. */
export const nameKey = (name: NamePath): string => toNamePath(name).join('.')

export function getValue(model: unknown, path: NameSegment[]): unknown {
  let current = model
  for (const key of path) {
    if (current === null || current === undefined) return undefined
    current = (current as Record<NameSegment, unknown>)[key]
  }
  return current
}

/** Write a value at a path. Missing objects on the way are created; a numeric segment creates an array. */
export function setValue(model: Record<NameSegment, unknown>, path: NameSegment[], value: unknown): void {
  let current = model
  path.forEach((key, i) => {
    if (i === path.length - 1) current[key] = value
    else {
      if (current[key] === null || typeof current[key] !== 'object') current[key] = typeof path[i + 1] === 'number' ? [] : {}
      current = current[key] as Record<NameSegment, unknown>
    }
  })
}

/** A deep copy of plain data (objects, arrays, dates); anything else is kept by reference. */
export function cloneValue<T>(value: T): T {
  if (Array.isArray(value)) return value.map(cloneValue) as T
  if (value instanceof Date) return new Date(value.getTime()) as T
  if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, cloneValue(v)])) as T
  }
  return value
}

/**
 * The rules that run for a trigger. A rule without its own `trigger` runs on the item's trigger (ant-design: the
 * form's `validateTrigger`, `change` by default). No trigger (a submit or `validate()`) runs every rule.
 */
export function rulesForTrigger(rules: FormRule[], trigger: string | undefined, fallback: string | string[] = 'change'): FormRule[] {
  if (!trigger) return rules
  return rules.filter((rule) => toArray(rule.trigger ?? fallback).includes(trigger))
}

const toArray = <T>(value: T | T[]): T[] => (Array.isArray(value) ? value : [value])

const fill = (template: string, values: Record<string, string>) => template.replace(/\$\{(\w+)\}/g, (_, key: string) => values[key] ?? '')

/** ant-design's wrapper: a validator may answer through the callback or with a promise, not both. */
function wrapValidator(rule: FormRule): RuleItem {
  const { trigger: _trigger, warningOnly: _warningOnly, validator, ...rest } = rule
  if (!validator) return rest as RuleItem
  return {
    ...(rest as RuleItem),
    validator: (_rule, value, callback) => {
      let promised = false
      const result = validator(rule, value, (error) => Promise.resolve().then(() => !promised && callback(error as never)))
      promised = !!result && typeof (result as Promise<unknown>).then === 'function'
      if (promised) (result as Promise<unknown>).then(() => callback(), (error: unknown) => callback((error as never) || ' '))
    },
  }
}

async function runRule(value: unknown, rule: FormRule, messages: Required<ValidateMessages>, variables: Record<string, string>): Promise<string[]> {
  const schema = new Schema({ field: wrapValidator(rule) })
  schema.messages({ required: messages.required, default: messages.default } as never)
  try {
    await schema.validate({ field: value }, { suppressWarning: true } as never)
    return []
  } catch (failure) {
    const errors = (failure as { errors?: Array<{ message?: string | Error }> }).errors
    if (!errors) return [fill(messages.default, variables)]
    return errors.map(({ message }) => fill(message instanceof Error ? message.message : String(message ?? messages.default), variables))
  }
}

/**
 * Run rules on one value. Without `validateFirst` every rule runs and every message is returned; with it, rules run
 * in order and stop at the first error. Messages of `warningOnly` rules are warnings, not errors.
 * `${label}` and `${name}` in a message are replaced.
 */
export async function validateValue(
  value: unknown,
  rules: FormRule[],
  options: { label?: string; name?: NamePath; messages?: ValidateMessages; validateFirst?: boolean } = {},
): Promise<RuleResult> {
  const name = nameKey(options.name ?? '')
  const variables = { label: options.label || name, name }
  const messages = { required: 'Please enter ${label}', default: 'Field validation error for ${label}', ...options.messages }
  // Warnings run last, as in ant-design.
  const ordered = [...rules].sort((a, b) => Number(!!a.warningOnly) - Number(!!b.warningOnly))
  const outcome: RuleResult = { errors: [], warnings: [] }
  const add = (rule: FormRule, found: string[]) => (rule.warningOnly ? outcome.warnings : outcome.errors).push(...found)
  if (options.validateFirst) {
    for (const rule of ordered) {
      const found = await runRule(value, rule, messages, variables)
      add(rule, found)
      if (found.length && !rule.warningOnly) break
    }
  } else {
    const all = await Promise.all(ordered.map((rule) => runRule(value, rule, messages, variables)))
    all.forEach((found, i) => add(ordered[i]!, found))
  }
  return outcome
}
