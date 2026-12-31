'use client'

/*
 * What it does: The state of one form: typed values, rules, messages at their fields, one submit at a time, errors of a server, reset.
 * It draws nothing. `item(name)` goes on an `IFormItem`, `control(name)` on the control inside, `props` on the native `<form>`.
 */
import { focusTarget, getValue, requestReveal, RULE_MESSAGES, validateValue, type FormRule, type ValidateMessages } from '@ispa-tech/element-core'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { useIspaConfig } from './config'
import { useBrowserLayoutEffect } from './field'

type Leaf = string | number | boolean | bigint | symbol | null | undefined | Date | Blob | ((...args: never[]) => unknown)
/** The names of the fields of `V`: `'title'`, `'address.city'`, `'rows.0.name'`; five levels deep. */
export type IspaFormName<V, Depth extends 0[] = []> = Depth['length'] extends 5
  ? never
  : V extends Leaf
    ? never
    : V extends ReadonlyArray<infer Row>
      ? `${number}` | `${number}.${IspaFormName<Row, [...Depth, 0]>}`
      : { [Key in keyof V & string]: Key | `${Key}.${IspaFormName<NonNullable<V[Key]>, [...Depth, 0]>}` }[keyof V & string]
type Get<V, Key extends string> = V extends ReadonlyArray<infer Row> ? Row : Key extends keyof V ? V[Key] : never
/** The type of the value at a name. */
export type IspaFormValue<V, Name extends string> = Name extends `${infer Key}.${infer Rest}` ? IspaFormValue<NonNullable<Get<V, Key>>, Rest> : Get<V, Name>

export interface IspaFormField {
  /** For the `IFormItem`, and the name of the field in the messages of its rules. */
  label?: string
  rules?: FormRule[]
}
export type IspaFormFields<V> = Partial<Record<IspaFormName<V>, IspaFormField>>
export type IspaFormErrors = Record<string, string[]>
type Given = { [name: string]: string | string[] | undefined }

export interface IspaSubmission {
  /** Aborted when the form is reset or goes away: give it to `fetch`. */
  signal: AbortSignal
  /**
   * What a server refused, by name (`rows.0.name`), as in a 422 answer of Laravel. A message is about the value that was sent, so it is not shown at a
   * field that has another one by now. Gives back what was not shown: `unknown` has no `item` on the page, `stale` is about a value that is gone.
   */
  setErrors: (errors: Given) => { unknown: IspaFormErrors; stale: IspaFormErrors }
}

export interface IspaFormOptions<V extends object> {
  /** The first values. Later ones are not read: call `reset(values)`. */
  initial: V
  /** Labels and rules by name. A function gets the values that are checked: for rows, and for a rule that compares two fields. */
  fields?: NoInfer<IspaFormFields<V> | ((values: V) => IspaFormFields<V>)>
  /** What is wrong with the values, by name, for a page that has its own function or schema for that. It runs beside the rules and may be async. */
  check?: (values: V) => Given | Promise<Given>
  /** Gets values that `check` and every rule passed. The form is pending until its promise settles, and takes no second submit before. */
  onSubmit: (values: V, submission: IspaSubmission) => unknown
  /** `outOfDate`: the values kept changing while they were checked, so nothing was sent and no field says why. */
  onFailed?: (info: { errors: IspaFormErrors; outOfDate: boolean }) => void
}

interface Shown {
  messages: string[]
  /** The value that the message is about. */
  about: unknown
  from: 'rule' | 'server'
}
interface State<V> {
  values: V
  errors: Record<string, Shown>
  pending: boolean
}

const ROUNDS = 10
/** Marks the reset event that the form raises itself. */
const OWN_RESET = 'ispa-form'
const rest = (ms: number) => new Promise((done) => setTimeout(done, ms))
const at = (values: unknown, name: string) => getValue(values, name.split('.'))

/** A new object with the value at the path. What is beside it stays the same object, so a change is seen by identity. */
function put(parent: unknown, [key, ...path]: string[], value: unknown): unknown {
  const copy = (Array.isArray(parent) ? [...parent] : { ...(parent as object) }) as Record<string, unknown>
  copy[key!] = path.length ? put(copy[key!], path, value) : value
  return copy
}

/** Where the field at `path` is after a change: a row is known by its object, also at another index. `null` when it is gone, or nobody can tell. */
function follow(before: unknown, after: unknown, path: string[]): string[] | null {
  if (before === after || !path.length) return path
  const [key, ...inner] = path as [string, ...string[]]
  let to = key
  if (Array.isArray(before) && Array.isArray(after)) {
    const row: unknown = before[+key]
    if (after[+key] !== row) {
      const index = after.indexOf(row)
      if (index >= 0) to = String(index)
      // The same number of rows and an unknown one in its place: this row was edited.
      else if (after.length !== before.length || before.includes(after[+key])) return null
    }
  }
  const next = follow(getValue(before, [key]), getValue(after, [to]), inner)
  return next && [to, ...next]
}

export function useIspaForm<V extends object>(options: IspaFormOptions<V>) {
  const { t } = useIspaConfig()
  const prefix = useId()
  const form = useRef<HTMLFormElement>(null)
  /** The names that have an item on the page: a message for another one is seen by nobody. */
  const drawn = new Set<string>()
  const latest = useRef({ options, t, drawn })
  useBrowserLayoutEffect(() => void (latest.current = { options, t, drawn }))

  const [first] = useState(options.initial)
  const [state, setState] = useState<State<V>>({ values: first, errors: {}, pending: false })
  const [methods] = useState(() => {
    /** The state of now, also between a change and its render. Nothing in it is ever changed in place. */
    let now = state
    let start = first
    /** The submit that runs. A ref and not the state: a second Enter can come before the next render. */
    let running: AbortController | undefined
    let toError = false
    let resets = 0
    let clearing = false
    /** The newest check of each field that has not answered. An older one that answers later says nothing. */
    let checks: Record<string, object> = {}

    const change = (part: Partial<State<V>>) => setState((now = { ...now, ...part }))
    const fieldsOf = (values: V) => {
      const { fields = {} } = latest.current.options
      return (typeof fields === 'function' ? fields(values) : fields) as Record<string, IspaFormField>
    }
    async function run(name: string, values: V, { label, rules = [] }: IspaFormField = {}) {
      const { t } = latest.current
      const messages = Object.fromEntries(Object.entries(RULE_MESSAGES).map(([key, text]) => [key, t(`ispa.form.${key}`, text)])) as ValidateMessages
      messages.required = t('ispa.form.required', 'Please enter ${label}')
      messages.default = t('ispa.form.invalid', '${label} is not valid')
      return (await validateValue(at(values, name), rules, { name: name.split('.'), label, messages })).errors
    }

    /** What is wrong with the values, for some fields or for all. */
    async function look(values: V, only?: string[]) {
      const fields = fieldsOf(values)
      const [found, given] = await Promise.all([
        Promise.all((only ?? Object.keys(fields)).map(async (name) => [name, await run(name, values, fields[name])] as const)),
        latest.current.options.check?.(values),
      ])
      const errors: IspaFormErrors = Object.fromEntries(found.filter(([, messages]) => messages.length))
      for (const [name, text] of Object.entries(given ?? {})) {
        if (text?.length && (!only || only.includes(name))) errors[name] = (errors[name] ?? []).concat(text)
      }
      return errors
    }
    /** Checks the fields until the values stand still, so that what is judged is what is there. `null` when they do not. */
    async function judge(only: string[] | undefined, over: () => boolean) {
      for (let round = 0; round <= ROUNDS && !over(); round++) {
        // Somebody types on: not one round for each key.
        if (round > 1) await rest(300)
        const { values } = now
        const errors = await look(values, only)
        if (values === now.values) return { values, errors }
      }
      return null
    }
    const shown = (errors: IspaFormErrors, from: Shown['from']) =>
      Object.fromEntries(Object.entries(errors).map(([name, messages]) => [name, { messages, about: at(now.values, name), from }]))
    const without = (names: string[]) => Object.fromEntries(Object.entries(now.errors).filter(([name]) => !names.includes(name)))

    /** A field that shows an error is checked at each change. Its old message stays until the answer, unless that takes long: a screen reader would read it again. */
    async function recheck(names: string[]) {
      const token = {}
      names.forEach((name) => (checks[name] = token))
      const current = () => names.filter((name) => checks[name] === token)
      const slow = setTimeout(() => change({ errors: without(current()) }), 200)
      const errors = await look(now.values, names).finally(() => clearTimeout(slow))
      const here = current()
      for (const name of here) delete checks[name]
      if (here.length) change({ errors: { ...without(here), ...shown(errors, 'rule') } })
    }

    function set<Name extends IspaFormName<V>>(name: Name, next: IspaFormValue<V, Name> | ((last: IspaFormValue<V, Name>) => IspaFormValue<V, Name>)) {
      const before = now.values
      const value = typeof next === 'function' ? (next as (last: unknown) => unknown)(at(before, name)) : next
      if (Object.is(value, at(before, name))) return
      const values = put(before, name.split('.'), value) as V
      const errors: State<V>['errors'] = {}
      const again: string[] = []
      const { fields, check } = latest.current.options
      const crossed = check || typeof fields === 'function'
      // A check that has not answered begins again: its old message may be gone already.
      for (const old of Object.keys(checks)) {
        const to = old in now.errors ? undefined : follow(before, values, old.split('.'))?.join('.')
        if (to !== undefined) again.push(to)
      }
      checks = {}
      for (const [old, error] of Object.entries(now.errors)) {
        const to = follow(before, values, old.split('.'))?.join('.')
        if (to === undefined) continue
        const same = Object.is(at(values, to), error.about)
        if (error.from === 'server' && !same) continue
        errors[to] = error
        // With a function a rule may read any other field, such as the password that is typed twice.
        if (error.from === 'rule' && (!same || crossed)) again.push(to)
      }
      change({ values, errors })
      if (again.length) void recheck(again)
    }

    const end = () => {
      running?.abort()
      running = undefined
    }

    async function submit() {
      if (running) return
      const own = (running = new AbortController())
      const over = () => own.signal.aborted
      try {
        change({ pending: true })
        const result = await judge(undefined, over)
        if (over()) return
        checks = {}
        if (!result || Object.keys(result.errors).length) {
          running = undefined
          toError = !!result
          change({ pending: false, ...(result && { errors: shown(result.errors, 'rule') }) })
          latest.current.options.onFailed?.({ errors: result?.errors ?? {}, outOfDate: !result })
          return
        }
        const sent = result.values
        change({ errors: {} })
        await latest.current.options.onSubmit(sent, {
          signal: own.signal,
          setErrors(given) {
            const unknown: IspaFormErrors = {}
            const stale: IspaFormErrors = {}
            const fresh: IspaFormErrors = {}
            for (const [name, text] of Object.entries(given)) {
              if (!text?.length) continue
              const messages = ([] as string[]).concat(text)
              const to = follow(sent, now.values, name.split('.'))?.join('.')
              if (over() || to === undefined || !Object.is(at(sent, name), at(now.values, to))) stale[name] = messages
              else if (!latest.current.drawn.has(to)) unknown[name] = messages
              else fresh[to] = messages
            }
            if (Object.keys(fresh).length) {
              toError = true
              change({ errors: { ...now.errors, ...shown(fresh, 'server') } })
            }
            return { unknown, stale }
          },
        })
      } finally {
        if (running === own) {
          running = undefined
          change({ pending: false })
        }
      }
    }

    return {
      set,
      submit,
      /** On the page, or on it again: React ran `end` when it was hidden, so nothing is pending. */
      begin() {
        if (now.pending && !running) change({ pending: false })
        return end
      },
      /** Checks the named fields, or all, and shows what is wrong without moving the focus. `true` when the values of now passed. */
      async validate(names?: Array<IspaFormName<V>>): Promise<boolean> {
        const own = resets
        const result = await judge(names, () => own !== resets)
        if (!result || result.values !== now.values || own !== resets) return false
        const asked = (names ?? Object.keys(now.errors)).filter((name) => now.errors[name]?.from !== 'server')
        change({ errors: { ...without(asked), ...shown(result.errors, 'rule') } })
        return !Object.keys(result.errors).length
      },
      /** The first values again, or new first values, without messages. A submit that runs is over: its signal is aborted and its answer is not shown. */
      reset(values: V = start) {
        end()
        resets++
        checks = {}
        toError = false
        clearing = true
        start = values
        change({ values, errors: {}, pending: false })
      },
      rendered() {
        if (clearing) {
          clearing = false
          // Text that a date field refused is not in the values: the controls hear of the reset as from a button, and drop it.
          form.current?.dispatchEvent(new CustomEvent('reset', { bubbles: true, detail: OWN_RESET }))
        }
        if (!toError || now.pending) return
        toError = false
        const marked = form.current?.querySelector('[aria-invalid="true"]')
        if (!marked) return
        const target = focusTarget(marked)
        target?.focus()
        if (!target || target === document.activeElement) return
        // In a closed panel or another tab, which opens first. Not in this effect, where React cannot render at once.
        setTimeout(() => {
          flushSync(() => requestReveal(marked))
          target.focus()
        })
      },
    }
  })

  // After the render: the fields are marked, and what was disabled while the form was pending can take the focus.
  useEffect(() => methods.rendered(), [methods, state])
  useEffect(() => methods.begin(), [methods])

  const fields = (typeof options.fields === 'function' ? options.fields(state.values) : (options.fields ?? {})) as Record<string, IspaFormField>
  const idOf = (name: string) => `${prefix}-${name}`
  const { set, validate, reset } = methods
  type Name = IspaFormName<V>
  return {
    values: state.values,
    /** The values are checked, or `onSubmit` is not settled. */
    pending: state.pending,
    set,
    validate,
    reset,
    /** For the native `<form>`. */
    props: {
      ref: form,
      noValidate: true,
      onSubmit: (event: FormEvent) => {
        event.preventDefault()
        // A form in a dialog may stand inside another one of the React tree.
        if (event.target === event.currentTarget) void methods.submit()
      },
      onReset: (event: FormEvent) => {
        if ((event.nativeEvent as CustomEvent).detail === OWN_RESET) return
        // The page has the values: the browser would write its own into the fields.
        event.preventDefault()
        if (event.target === event.currentTarget && !state.pending) reset()
      },
    },
    /** For the `IFormItem`. */
    item: (name: Name) => {
      drawn.add(name)
      return {
        label: fields[name]?.label,
        htmlFor: idOf(name),
        required: fields[name]?.rules?.some((rule) => rule.required && !rule.warningOnly) || undefined,
        error: state.errors[name]?.messages.join(' '),
      }
    },
    /** For the control inside. A cleared select gives `null`, because JSON leaves `undefined` out. */
    control: <N extends Name>(name: N) => ({
      id: idOf(name),
      name: name as string,
      value: at(state.values, name) as IspaFormValue<V, N>,
      onChange: (next: unknown) => set(name, () => fromControl(next) as IspaFormValue<V, N>),
    }),
    /** For a single `ICheckbox`. */
    checked: (name: Name) => ({
      id: idOf(name),
      name: name as string,
      checked: !!at(state.values, name),
      onChange: (event: { target: { checked: boolean } }) => set(name, () => event.target.checked as IspaFormValue<V, Name>),
    }),
  }
}
export type IspaForm<V extends object> = ReturnType<typeof useIspaForm<V>>

/** A control gives its value, or as a native field its event. */
function fromControl(next: unknown) {
  if (next && typeof next === 'object' && 'nativeEvent' in next && 'target' in next) return (next.target as HTMLInputElement).value
  return next ?? null
}
