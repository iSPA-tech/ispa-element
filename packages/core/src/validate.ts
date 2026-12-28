import Imported, { type RuleItem } from 'async-validator'

// async-validator ships a CommonJS build for Node and names no ESM entry Node understands. Node (a server render, a
// test runner that does not bundle dependencies) then hands over the module object with the class under `default`;
// a bundler hands over the class itself.
const Schema = (Imported as unknown as { default?: typeof Imported }).default ?? Imported

// async-validator prints every failed rule to the console outside production; a form error is not a bug.
;(Schema as unknown as { warning: () => void }).warning = () => {}

/** One part of a field name: an object key or an array index. */
export type NameSegment = string | number
/** A field name: `'title'`, `0`, or a path `['address', 'city']`. */
export type NamePath = NameSegment | NameSegment[]

/**
 * A validation rule in the form item's shape, which is async-validator's rule with `trigger` and `warningOnly` added.
 * `validator(rule, value, callback)` may call the callback, return a promise (a rejected promise's reason, a string or an
 * Error, is the message), or answer at once: `true` passes; `false`, an Error or a list of errors fails.
 */
export type FormRule = Omit<RuleItem, 'validator' | 'message'> & {
  message?: string
  trigger?: string | string[]
  warningOnly?: boolean
  validator?: (rule: FormRule, value: unknown, callback: (error?: string | Error) => void) => unknown
}

/**
 * The texts of the built-in rules, as `packages/contracts/components/form.md` lists them. `${label}` is the field; the other
 * names in braces are the values of the rule.
 */
export const RULE_MESSAGES = {
  email: '${label} is not a valid email',
  url: '${label} is not a valid url',
  number: '${label} is not a number',
  integer: '${label} is not an integer',
  date: '${label} is not a date',
  whitespace: '${label} cannot be empty',
  enum: '${label} must be one of ${values}',
  pattern: '${label} value ${value} does not match pattern ${pattern}',
  'string-len': '${label} must be exactly ${len} characters',
  'string-min': '${label} must be at least ${min} characters',
  'string-max': '${label} cannot be longer than ${max} characters',
  'string-range': '${label} must be between ${min} and ${max} characters',
  'number-len': '${label} must equal ${len}',
  'number-min': '${label} cannot be less than ${min}',
  'number-max': '${label} cannot be greater than ${max}',
  'number-range': '${label} must be between ${min} and ${max}',
  'array-len': '${label} must be exactly ${len} in length',
  'array-min': '${label} cannot be less than ${min} in length',
  'array-max': '${label} cannot be greater than ${max} in length',
  'array-range': '${label} must be between ${min} and ${max} in length',
}
export type RuleMessageKey = keyof typeof RULE_MESSAGES

/** Texts that replace the defaults: a page passes its own language here. */
export type ValidateMessages = { required?: string; default?: string } & Partial<Record<RuleMessageKey, string>>
type Messages = Required<ValidateMessages>

export type RuleResult = { errors: string[]; warnings: string[] }

export const toNamePath = (name: NamePath | undefined | null): NameSegment[] =>
  name === undefined || name === null || name === '' ? [] : Array.isArray(name) ? [...name] : [name]

/** The key a name path is stored under: segments joined with a dot. */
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
 * The rules that run for a trigger. A rule without its own `trigger` runs on the item's trigger (the
 * form's `validateTrigger`, `change` by default). No trigger (a submit or `validate()`) runs every rule.
 */
export function rulesForTrigger(rules: FormRule[], trigger: string | undefined, fallback: string | string[] = 'change'): FormRule[] {
  if (!trigger) return rules
  return rules.filter((rule) => toArray(rule.trigger ?? fallback).includes(trigger))
}

const toArray = <T>(value: T | T[]): T[] => (Array.isArray(value) ? value : [value])

const fill = (template: string, values: Record<string, unknown>) => template.replace(/\$\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))

/** Our texts in the shape async-validator wants: it calls each one with the field and the values of the failed rule. */
function libraryMessages(messages: Messages) {
  const text = (key: RuleMessageKey, ...names: string[]) => (label: string, ...values: unknown[]) => fill(messages[key], { label, ...Object.fromEntries(names.map((name, i) => [name, values[i]])) })
  const sizes = (type: 'string' | 'number' | 'array') => ({ len: text(`${type}-len`, 'len'), min: text(`${type}-min`, 'min'), max: text(`${type}-max`, 'max'), range: text(`${type}-range`, 'min', 'max') })
  return {
    required: messages.required,
    default: messages.default,
    whitespace: text('whitespace'),
    enum: text('enum', 'values'),
    types: { email: text('email'), url: text('url'), number: text('number'), integer: text('integer'), date: text('date') },
    string: sizes('string'),
    number: sizes('number'),
    array: sizes('array'),
    pattern: { mismatch: text('pattern', 'value', 'pattern') },
  }
}

/** The validator wrapper: a validator may answer through the callback, with a promise, or with its return value. */
function wrapValidator(rule: FormRule, messages: Messages): RuleItem {
  const { trigger: _trigger, warningOnly: _warningOnly, validator, ...rest } = rule
  if (!validator) return rest as RuleItem
  return {
    ...(rest as RuleItem),
    validator: (_rule, value, callback) => {
      let promised = false
      let called = false
      // Returns nothing: `(rule, value, callback) => callback('Bad')` must not look like a returned promise.
      const result = validator(rule, value, (error) => {
        called = true
        void Promise.resolve().then(() => !promised && callback(error as never))
      })
      promised = !!result && typeof (result as Promise<unknown>).then === 'function'
      if (promised) (result as Promise<unknown>).then(() => callback(), (error: unknown) => callback((error as never) || ' '))
      else if (called) return
      else if (result === true) callback()
      else if (result === false) callback(messages.default)
      else if (result instanceof Error) callback(result.message || messages.default)
      else if (Array.isArray(result)) callback(result as never)
    },
  }
}

async function runRule(value: unknown, rule: FormRule, messages: Messages, variables: Record<string, string>, label: string | undefined): Promise<string[]> {
  // The built-in messages name the field by its key, so the label is the key. A `fullField` on the rule would name it
  // too, but async-validator then no longer sees a rule that only says `required` and checks the value as a string.
  // The label is the key async-validator names in its texts. A name every object already has (constructor, toString,
  // __proto__) cannot be a key of its plain objects, so such a label is named "field" there.
  const key = label && !(label in {}) ? label : 'field'
  const item = wrapValidator(rule, messages)
  // An `asyncValidator` rule is called by async-validator itself. It keeps what it was handed while the key was always
  // "field": `rule.field` is "field" and `source` is `{ field: value }`.
  const { asyncValidator } = item
  if (asyncValidator && key !== 'field') {
    // On the rule async-validator made, not on a copy: the function may use `this` and may write a message on the rule.
    item.asyncValidator = (inner, value, callback, _source, options) => {
      inner.field = 'field'
      return asyncValidator.call(inner, inner, value, callback, { field: value }, options)
    }
  }
  const schema = new Schema({ [key]: item })
  schema.messages(libraryMessages(messages) as never)
  try {
    await schema.validate({ [key]: value }, { suppressWarning: true } as never)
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
 * `${label}` and `${name}` in a message are replaced. The built-in messages name the field by its label ("field" without one);
 * `messages` replaces their texts.
 */
export async function validateValue(
  value: unknown,
  rules: FormRule[],
  options: { label?: string; name?: NamePath; messages?: ValidateMessages; validateFirst?: boolean } = {},
): Promise<RuleResult> {
  const name = nameKey(options.name ?? '')
  const variables = { label: options.label || name, name }
  const messages = { required: 'Please enter ${label}', default: 'Field validation error for ${label}', ...RULE_MESSAGES, ...options.messages }
  // Warnings run last.
  const ordered = [...rules].sort((a, b) => Number(!!a.warningOnly) - Number(!!b.warningOnly))
  const outcome: RuleResult = { errors: [], warnings: [] }
  const add = (rule: FormRule, found: string[]) => (rule.warningOnly ? outcome.warnings : outcome.errors).push(...found)
  if (options.validateFirst) {
    for (const rule of ordered) {
      const found = await runRule(value, rule, messages, variables, options.label)
      add(rule, found)
      if (found.length && !rule.warningOnly) break
    }
  } else {
    const all = await Promise.all(ordered.map((rule) => runRule(value, rule, messages, variables, options.label)))
    all.forEach((found, i) => add(ordered[i]!, found))
  }
  return outcome
}
