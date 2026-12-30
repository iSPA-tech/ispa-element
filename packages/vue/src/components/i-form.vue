<!--
  What it does: A form that validates its i-form-item fields against rules, with horizontal, vertical and inline layouts and validation methods.
  How to use it: props model, rules, layout, labelCol, wrapperCol, labelAlign, colon, labelSpacing, disabled, validateTrigger, name, errorSummary; slots default; events submit, finish, finishFailed.
  Footprint: fluid, height the items; inline puts them in a wrapping row.
  Needs: form-item.
  Docs: https://element.ispa.tech/components/form
-->
<script setup lang="ts">
import { cloneValue, getValue, nameKey, setValue, toNamePath, type FormRule, type NamePath, type NameSegment } from '@ispa-tech/element-core'
import { focusTarget, requestReveal } from '@ispa-tech/element-core'
import { computed, nextTick, normalizeClass, onBeforeUnmount, provide, ref, shallowReactive, toRaw, useAttrs, useId, watch, type PropType } from 'vue'
import { useIspaConfig } from '../config'
import { FORM, type FieldErrors, type FieldErrorsResult, type FormCol, type FormContext, type FormFieldEntry, type FormLayout, type LabelSpacing, type ShownFieldError, type SubmitEndCause, type ValidateErrorInfo } from '../form-context'
import { plainValues, rowsOf, sameRows, type Rows } from '../form-rows'
import { copyOf, differs, followValues, noteValue, sameValue } from '../form-values'

defineOptions({ name: 'IForm' })

const props = defineProps({
  /** The values. Items read and reset the value at their `name`. */
  model: { type: Object as PropType<Record<string, unknown>>, default: undefined },
  /** Rules by field name; a nested name is keyed `'address.city'` or nested like the model. */
  rules: { type: Object as PropType<Record<string, FormRule | FormRule[]>>, default: undefined },
  layout: { type: String as PropType<FormLayout>, default: 'horizontal' },
  labelCol: { type: Object as PropType<FormCol>, default: undefined },
  wrapperCol: { type: Object as PropType<FormCol>, default: undefined },
  labelAlign: { type: String as PropType<'left' | 'right'>, default: 'right' },
  colon: { type: Boolean, default: true },
  /** Space under the labels of the vertical layout: `default` 8px, `tight` 4px, `none`. */
  labelSpacing: { type: String as PropType<LabelSpacing>, default: 'default' },
  /** Disables every native control inside. */
  disabled: { type: Boolean, default: false },
  /** When a rule without its own `trigger` runs: `change` or `blur`. By default on blur, and on change once the item shows a message. */
  validateTrigger: { type: [String, Array] as PropType<string | string[]>, default: undefined },
  /** Prefix of the ids the items give their controls. */
  name: { type: String, default: undefined },
  /** After a failed submit, a box at the top lists every field in error as a link to its control. */
  errorSummary: { type: Boolean, default: false },
  /**
   * @internal Not part of the public API: unstable, and may change or go without a release note. The longest a submit waits for its
   * checks, in milliseconds from the submit. Then `finishFailed` comes with `reason: 'timeout'`. No limit by default.
   */
  submitTimeout: { type: Number, default: undefined },
  /**
   * @internal Not part of the public API: unstable, and may change or go without a release note. Hears why a submit ended without
   * `finish` although no rule refused it, before the event, if there is one. The events themselves do not name the cause.
   */
  submitEnded: { type: Function as PropType<(info: { cause: SubmitEndCause }) => void>, default: undefined },
})

const emit = defineEmits<{
  submit: [event: Event]
  finish: [values: Record<string, unknown>]
  finishFailed: [info: ValidateErrorInfo]
}>()

// Reactive, so the error summary follows the items as they come and go.
const fields = shallowReactive(new Map<symbol, FormFieldEntry>())
/**
 * What the form held at one moment: the model with the plain values in it, and the name and value of each field. `rows`: the records and lists
 * on the way to the fields.
 */
type Moment = { model: unknown; plain: Record<string, unknown>; checked: Map<FormFieldEntry, Pick<Checked, 'name' | 'noted'>>; rows: Rows }
/** Messages of `setFieldErrors`, with the field, the value and the rows they are about. `fresh`: given for the values of now, and not rendered yet. */
type ServerError = Pick<Checked, 'name' | 'noted'> & { errors: string[]; moment: Moment; rows: Rows; fresh: boolean }
/** The messages that `setFieldErrors` gave to fields. No rule reads them and no submit waits for them. */
const serverErrors = shallowReactive(new Map<FormFieldEntry, ServerError>())
/** Pickers in an item without a name, or in none. */
const loose: NonNullable<FormContext['loose']> = new Map()
/** Counts what controls report. An edit in a model that is not reactive is seen by this only. */
const edits = ref(0)

provide(FORM, {
  model: computed(() => props.model),
  rules: computed(() => props.rules),
  name: computed(() => props.name),
  layout: computed(() => props.layout),
  labelCol: computed(() => props.labelCol),
  wrapperCol: computed(() => props.wrapperCol),
  labelAlign: computed(() => props.labelAlign),
  colon: computed(() => props.colon),
  labelSpacing: computed(() => props.labelSpacing),
  validateTrigger: computed(() => props.validateTrigger),
  disabled: computed(() => props.disabled),
  serverErrors: (entry) => serverErrors.get(entry)?.errors,
  fieldChanged: () => void edits.value++,
  loose,
  register: (key, entry) => fields.set(key, entry),
  unregister: (key) => {
    const field = fields.get(key)
    fields.delete(key)
    if (field && pending?.checked?.has(field)) fieldLeft(pending)
  },
})

/** `undefined` is every field; otherwise a list of names, each a string or a path. */
const toNameList = (names?: NamePath | NamePath[]): NameSegment[][] | undefined =>
  names === undefined ? undefined : (Array.isArray(names) ? names : [names]).map((name) => toNamePath(name as NamePath))
/** The fields of each name with their place in the form. Kept, because a rule can name one field thousands of times in a large form. */
const byName = computed(() => {
  const index = new Map<string, Array<{ place: number; field: FormFieldEntry }>>()
  ;[...fields.values()].forEach((field, place) => {
    const key = nameKey(field.name())
    index.set(key, [...(index.get(key) ?? []), { place, field }])
  })
  return index
})
const pick = (names?: NamePath[]) => {
  const list = toNameList(names)
  if (!list) return [...fields.values()]
  const found = [...new Set(list.map(nameKey))].flatMap((key) => byName.value.get(key) ?? [])
  return found.sort((a, b) => a.place - b.place).map(({ field }) => field)
}

/** The values at these names, in a new object of the model's shape. */
function getFieldsValue(names?: NamePath[]): Record<string, unknown> {
  const list = toNameList(names) ?? [...fields.values()].map((field) => field.name())
  const out: Record<string, unknown> = {}
  for (const name of list) place(out, name, cloneValue(getValue(props.model, name)))
  return out
}

/**
 * Puts a value at its name in an object that is handed over. An instance is in there as it is, so a field inside it is there already: to write
 * it would change the model of the page.
 */
function place(values: Record<string, unknown>, name: NameSegment[], value: unknown) {
  let parent: unknown = values
  for (const key of name.slice(0, -1)) {
    parent = (parent as Record<NameSegment, unknown>)[key]
    if (!parent || typeof parent !== 'object') break
    if (!Array.isArray(parent) && Object.getPrototypeOf(parent) !== Object.prototype) return
  }
  setValue(values, name, value)
}

type FieldRun = ReturnType<FormFieldEntry['validate']>
type RunResults = Awaited<FieldRun>[]
let latest: Promise<RunResults> | undefined
/**
 * The value a field had when its run started, as `noteValue` notes it, so no rule can change it, and `shape`: its name and whether it had rules and was required. `run` is missing when it has
 * no rules; `result` until the run has answered. `queued`: its round has not come to it yet.
 */
type Checked = { name: NameSegment[]; noted: unknown; shape: string; queued?: boolean; run?: FieldRun; result?: Awaited<FieldRun> }
/**
 * One submit, from its event to its answer. `checked` holds the newest run of each field and is missing until the submit starts its own;
 * all its values are those that the model held at one moment, the start of the newest `round`, and `values` tells which of them differed
 * since. `stale`: values of its checks differed, and the next round has not begun. `again`: how many rounds were needed after the first, but those that somebody who types
 * caused. `began`: when the newest round did. `pause`: the timer of the next round. `rest`: how long the values must rest before it at least.
 * `disturbed`: they changed while no rule ran. `waited`: how long the submit has waited for them in all.
 */
type Submit = {
  checked?: Map<FormFieldEntry, Checked>
  values?: ReturnType<typeof followValues<FormFieldEntry>>
  round?: symbol
  stale?: boolean
  leaving?: boolean
  again: number
  began: number
  rest: number
  disturbed?: boolean
  pause?: ReturnType<typeof setTimeout>
  waited: number
  timer?: ReturnType<typeof setTimeout>
}
// The submit that waits for an answer. A newer submit, a reset and an unmount end it; what its runs find later is then ignored.
let pending: Submit | undefined
const runsOf = (checked: Iterable<Checked>) => Promise.all([...checked].flatMap(({ run }) => run ?? []))

/**
 * One logical validation cycle: what one submit, or one `validate()` of the page, causes. It lasts until no submit and no check of the
 * form waits any more (`atRest`), so it also holds what a rule starts after an `await`: the check of that rule still waits then. A browser
 * cannot tell who calls after an `await`, so a call of the page in that time belongs to the cycle too, and the limits are far above
 * what a page does.
 * `counts`: how often each field was named. `inside`: the checks that calls started while others waited, and that wait. `look`: the share of the limit
 * at which the values are looked at next, `seen` what they were then. `rounds`: what calls caused in a submit. `restarts`: the submits and
 * resets while older checks still waited.
 */
type Cycle = { counts: Map<FormFieldEntry, number>; validations: number; inside: number; look: number; seen?: Map<FormFieldEntry, unknown>; rounds: number; restarts: number; stopped?: boolean }
let cycle: Cycle | undefined
/**
 * The checks that have not answered, the oldest first, also those that newer ones replaced: a rule in one of them can still call `validate()`.
 * `depth`: how many calls of rules at least led to it, one after the other. Only a rule that waits can call, so a call is one deeper than the
 * oldest check, whoever made it. `released`: its field was reset. Its rule may still run, but nothing waits for it.
 */
const waiting = new Map<{ depth: number; inside?: Cycle; released?: boolean }, FormFieldEntry>()
/** The fields whose rules run at this moment, each started at once by a rule of the one before it. */
const running: FormFieldEntry[] = []
/** The cycle for which `validate()` starts checks at this moment, when others waited. */
let inside: Cycle | undefined
/** The `validate()` calls that have not answered their caller. `end` rejects one as out of date. */
const calls = new Set<{ fields: FormFieldEntry[]; end: () => void }>()
const atRest = () => !waiting.size && !pending

const failedFields = (results: RunResults) => results.filter((r) => r.errors.length).map(({ name, errors, warnings }) => ({ name, errors, warnings }))

const shapeOf = (field: FormFieldEntry) => JSON.stringify([field.name(), field.hasRules(), field.required(), field.heldText?.()])

/** What the model holds for a field now. A submit hands over what was checked, so it keeps the noted value and its rules get copies; `validate()` alone checks the model. */
function note(field: FormFieldEntry, submit?: Submit): Checked {
  const name = field.name()
  if (!submit) return { name, noted: undefined, shape: '' }
  return { name, noted: submit.values?.has(field) ? submit.values.noted(field) : noteValue(getValue(props.model, name)), shape: shapeOf(field) }
}

// How many turns of the promise queue the form looks at the values after each function of a rule. Rules that were started together and go on
// after the same number of `await`s follow each other directly there; a look that was queued behind each of them comes in between.
// The answer of a rule comes one turn after its last `await`, so 11 looks cover ten of them.
const LOOKS = 11
function lookAfter(submit: Submit, looks = LOOKS) {
  if (looks && pending === submit) queueMicrotask(() => (submit.values?.look(), lookAfter(submit, looks - 1)))
}

/** Starts the rules of one field. A submit takes the run as its newest of that field, with the value that its round noted. */
function startRun(field: FormFieldEntry, submit?: Submit, started = note(field, submit)): Checked {
  started.queued = false
  // Before the rules start: one of them can reset the form or validate a field itself.
  submit?.checked?.set(field, started)
  if (field.hasRules()) {
    // The rules of a submit get a copy, and each function in them one of its own (`forSubmit`): `finish` has the value of the model. Before each
    // function: a value that a rule writes at once and a later one puts back is there for the rules between them.
    const run = submit ? ([copyOf(started.noted), { before: () => submit.values?.look(), after: () => lookAfter(submit) }] as const) : ([getValue(props.model, started.name)] as const)
    const check = { depth: (waiting.keys().next().value?.depth ?? 0) + (inside ? 1 : 0), inside }
    waiting.set(check, field)
    if (inside) inside.inside++
    const answered = (result?: Awaited<FieldRun>) => {
      started.result = result
      waiting.delete(check)
      if (check.inside) check.inside.inside--
      if (atRest()) cycle = undefined
    }
    running.push(field)
    try {
      started.run = field.validate(undefined, ...run)
    } finally {
      running.pop()
    }
    started.run.then(answered, () => answered())
  }
  return started
}

/**
 * One check of all fields that the form has now, for the submit; it replaces everything the submit held. A rule that runs at once can end
 * the submit or cause a newer round, and this one then starts nothing more. It ends the submit itself when a value cannot be read.
 */
function startRound(submit: Submit) {
  const round = (submit.round = Symbol())
  clearTimeout(submit.pause)
  Object.assign(submit, { stale: false, pause: undefined, began: Date.now() })
  try {
    followFields(submit)
    submit.checked = new Map(pick().map((field) => [field, { ...note(field, submit), queued: true }]))
    for (const [field, checked] of [...submit.checked]) {
      startRun(field, submit, checked)
      if (pending !== submit || submit.round !== round) return
    }
  } catch (error) {
    failSubmit(submit, error)
    // A `validate()` that caused this round starts its own checks.
    submit.checked = new Map()
  }
}

/** From now on the submit knows when the value of one of its fields differs from the one of this moment. */
function followFields(submit: Submit) {
  submit.values ??= followValues((field) => getValue(props.model, field.name()))
  submit.values.renew(pick())
}

/** The fields of the form are not those that the round checked: one came, or has another name, or needs a value now. */
function fieldsDiffer(checked: Map<FormFieldEntry, Checked>): boolean {
  const now = pick()
  return now.length !== checked.size || now.some((field) => checked.get(field)?.shape !== shapeOf(field))
}

/** A field of the submit is gone. Its rule may never answer, so the submit waits for the others only and leaves it out. */
function fieldLeft(submit: Submit) {
  if (submit.leaving) return
  submit.leaving = true
  // Many can go at once.
  queueMicrotask(() => {
    submit.leaving = false
    if (pending !== submit) return
    const now = new Set(pick())
    const gone = [...submit.checked!.keys()].filter((field) => !now.has(field))
    if (!gone.length) return
    for (const field of gone) submit.checked!.delete(field)
    void followRuns(submit)
  })
}

// More than a person or a page causes. MAX_REPEATS: validations of a field while no value of the form changes, and calls that rules make inside
// each other at once, which also fill the stack. MAX_VALIDATIONS: all calls of `validate()` in a cycle, the rounds that they cause in a submit, and
// submits and resets while checks wait.
const MAX_REPEATS = 100
const MAX_VALIDATIONS = 1000
// Calls that follow from each other, one after the other, before the form takes them for a chain that may come back.
const CHAIN = 10
// The rounds after the first one of a submit, each because a value had changed at the end of the one before. A rule can ask a server, so few.
const MAX_ROUNDS = 10
// After FREE_ROUNDS a round no longer follows at once: the form first waits until no value has changed for some time. A rule writes only while it
// runs, and none runs then, so a write in that time is that of somebody who types or of the page. Such rounds do not count; the time that a
// submit waits in this way does, up to MAX_WAIT. The values must rest at least QUIET milliseconds, and as long as the round took, because who
// writes once in each round also writes in that time. Each time that it was not enough it is doubled, up to MAX_QUIET, or as long as the round took
// up to MAX_REST. The form looks PARTS times in that time.
const FREE_ROUNDS = 2
const QUIET = 300
const MAX_QUIET = 4800
const MAX_REST = 10_000
const PARTS = 4
const MAX_WAIT = 60_000

/** MAX_VALIDATIONS for calls that each start the rules of so many fields: from 50 fields on fewer, about 50,000 rules in all, but not less than MAX_REPEATS calls. */
const callsOf = (size: number) => Math.min(MAX_VALIDATIONS, Math.max(MAX_REPEATS, (50 * MAX_VALIDATIONS) / size))
const newCycle = (restarts = 0): Cycle => ({ counts: new Map(), validations: 0, inside: 0, look: 0.5, rounds: 0, restarts })

/**
 * Takes a `validate()` of these fields into the cycle that runs, or starts one. False when it must not run: it would go on for ever.
 *
 * A cycle comes back to a field because of that field. Many fields that validate one shared field do not, so the limits grow with the
 * fields that a call leaves out: only those can have made it without coming back. A call that names every field always comes back.
 */
function joinCycle(chosen: FormFieldEntry[]): boolean {
  if (!cycle || atRest()) cycle = newCycle()
  if (cycle.stopped) return false
  const { counts } = cycle
  // Nothing that a call started still waits, so no chain goes on: the page calls, or a rule of the first checks.
  if (!cycle.inside) {
    counts.clear()
    Object.assign(cycle, { look: 0.5, seen: undefined })
  }
  let most = 0
  for (const field of chosen) {
    const count = (counts.get(field) ?? 0) + 1
    counts.set(field, count)
    most = Math.max(most, count)
  }
  const [named, others] = [Math.max(1, chosen.length), fields.size - chosen.length]
  // One rule can validate a field for each row of a list, and ten calls of each other field are fine too, shared by the fields of the call. When
  // calls follow from each other the chain may be one that comes back, and only what a chain through all fields makes is left.
  const chain = (waiting.keys().next().value?.depth ?? 0) >= CHAIN
  const base = chain ? MAX_REPEATS : Math.max(MAX_REPEATS, MAX_VALIDATIONS / named)
  // The more fields a call names, the fewer calls: they start about 20,000 rules at most.
  const share = most / (Math.min(base, Math.max(20, (20 * MAX_VALIDATIONS) / named)) + others * Math.max(1, chain ? 0 : 10 / named))
  // A chain through all fields, each of which validates the next one at once, makes half the square of their number.
  const all = callsOf(named) + (others * (10 + fields.size / 2)) / named
  let endless = ++cycle.validations > all || cycle.restarts > MAX_VALIDATIONS
  // The calls inside each other are known exactly.
  endless ||= running.length >= MAX_REPEATS - 1 && chosen.some((field) => running.includes(field))
  if (!endless && share >= cycle.look) {
    // The values are looked at only here, twice before the limit. When one has changed, somebody works in the form.
    const seen = new Map(pick().map((field) => [field, noteValue(getValue(props.model, field.name()))]))
    endless = !!cycle.seen && [...cycle.seen].every(([field, value]) => sameValue(value, getValue(props.model, field.name())))
    Object.assign(cycle, { seen, look: share + 0.5 })
  }
  if (endless) stopCycle(cycle)
  return !endless
}

/** Which limit was reached, and what the page can do. `names`: the fields. */
const LIMITS = {
  calls: (names: string) => `a validation that never ends was stopped. Rules keep calling validate() or submitting the form, again and again for: ${names}. Let a rule validate another field only when that field does not validate it back.`,
  rounds: (names: string) => `a submit was stopped after ${MAX_ROUNDS} more rounds of its rules, because values changed during each round, again and again for: ${names}. When a rule writes them, let it write a value only when it differs, and keep a state that it sets for the time of its check out of the fields.`,
  wait: (names: string) => `a submit was stopped after ${MAX_WAIT / 1000} seconds of waiting, because values kept changing, again and again for: ${names}. Somebody typed on, or the page writes them again and again. Keep a value that changes by itself, such as a progress or the time, out of the fields.`,
}

/**
 * Ends a cycle that would go on for ever. The validation that reached the limit starts no rule; it and every call that still waits
 * are answered as out of date, the submit gives up, and no field stays busy. Until the checks that wait have answered, or the next submit
 * or reset, more calls are refused in the same way, because they can come from the same rules. `written`: the fields whose new values
 * caused it, when no call did.
 */
function stopCycle(ended: Cycle, limit: keyof typeof LIMITS = 'calls', written: FormFieldEntry[] = []) {
  try {
    if (process.env.NODE_ENV === 'development') {
      const most = Math.max(0, ...ended.counts.values())
      const repeated = limit !== 'calls' ? written : pick().filter((field) => (ended.counts.get(field) ?? 0) >= Math.max(1, most / 2))
      const names = new Set((repeated.length ? repeated : [...waiting.values()]).map((field) => `"${nameKey(field.name())}"`))
      console.warn(`[ispa-element] IForm: ${LIMITS[limit]([...names].join(', ') || 'the fields that the form has')}`)
    }
  } catch {
    // A page without a bundler has no `process`.
  }
  ended.stopped = true
  giveUp('validation_limit', { outOfDate: true })
  for (const field of waiting.values()) field.cancel?.()
  for (const call of calls) call.end()
}

/**
 * Run the rules of these fields (all by default). Resolves with their values; rejects with
 * `{ values, errorFields, outOfDate }`. `outOfDate` is true when a newer validation started, when the fields were reset or removed
 * before the rules answered, and when the validation was part of a cycle that never ends.
 */
function validateFields(names?: NamePath[]): Promise<Record<string, unknown>> {
  if (!props.model) return Promise.reject(new Error('i-form: `model` is required to validate'))
  const result = new Promise<Record<string, unknown>>((resolve, reject) => {
    const refuse = (errorFields: ValidateErrorInfo['errorFields'], outOfDate: boolean) => {
      // The rules of a stopped cycle have made hundreds of calls, and nobody looks at the values then: they are copied when somebody does.
      let values: Record<string, unknown> | undefined
      try {
        if (!cycle?.stopped) values = getFieldsValue(names)
      } catch (error) {
        return reject(error)
      }
      reject({ get values() { return (values ??= getFieldsValue(names)) }, errorFields, outOfDate } satisfies ValidateErrorInfo)
    }
    if (cycle?.stopped) return refuse([], true)
    const chosen = pick(names)
    // No submit: the page can call this at any key, so the field with the focus keeps its text.
    chosen.forEach((field) => field.settle?.(true))
    // They stop the submit of the form, so they answer a check of the whole form too. They have no name to give.
    const others = names === undefined ? [...loose.values()].filter((text) => text.in(root.value)) : []
    others.forEach((text) => text.settle(true))
    // Whoever saves after this call must not get the value before for text that says another one. The text stays, and the field shows no error: the
    // page can ask at each key.
    const unfinished = new Set([...chosen, ...others].filter((field) => field.unfinished?.()))
    const call = { fields: chosen, end: () => void (calls.delete(call) && refuse([], true)) }
    calls.add(call)
    const caused = !atRest()
    if (!joinCycle(chosen)) return call.end()
    const run = startFields(chosen, names !== undefined, caused)
    if (!run) return call.end()
    latest = run
    run.then(
      (results) => {
        // A reset or the end of the cycle has answered already.
        if (!calls.delete(call)) return
        const failed = failedFields(results)
        const typed = [config.t('ispa.form.unfinished', 'Finish typing in this field first')]
        const left = (field: FormFieldEntry | (typeof others)[number]) => unfinished.has(field) || field.unfinished?.()
        const errorFields = [
          ...failed,
          ...chosen.flatMap((field) => (left(field) && !failed.some(({ name }) => JSON.stringify(name) === JSON.stringify(field.name())) ? { name: field.name(), errors: typed, warnings: [] } : [])),
          ...others.flatMap((text) => (text.message() || left(text) ? { name: [], errors: text.message() ? [text.message()] : typed, warnings: [] } : [])),
        ]
        if (errorFields.length || latest !== run) return refuse(errorFields, latest !== run)
        try {
          resolve(getFieldsValue(names))
        } catch (error) {
          // A value that cannot be copied.
          reject(error)
        }
      },
      (error) => (calls.delete(call), reject(error)),
    )
  })
  // A rejection nobody awaits is not an error in the console.
  result.catch(() => {})
  return result
}

/**
 * Starts the checks of one `validate()`, for the submit that waits too. When one of its fields has changed since the submit noted it, the
 * submit checks all its fields again, or its values would be of two moments; what changed elsewhere is found when all have answered.
 * Nothing when a rule that ran at once made the cycle end.
 */
function startFields(chosen: FormFieldEntry[], named: boolean, caused: boolean): Promise<RunResults> | undefined {
  const submit = pending?.checked && pending
  const own = cycle!
  const outer = inside
  inside = caused ? own : undefined
  try {
    // A check of every field replaces all of the submit, also what it holds of a field that is gone.
    const round = !!submit && (!named || chosen.some((field) => !submit.checked!.has(field) || submit.values!.moved(field)))
    if (round) {
      // A round comes back to every field, also to those whose rules run at this moment.
      if (++own.rounds > callsOf(fields.size) || running.length >= MAX_REPEATS - 1) return void stopCycle(own)
      startRound(submit)
    }
    const started: Checked[] = []
    for (const field of chosen) {
      if (own.stopped) return
      // The caller hears of the fields it named from the runs of the round. A round that ended early may not have come to them.
      const checked = round ? submit.checked!.get(field) : undefined
      started.push(checked && !checked.queued ? checked : startRun(field, pending === submit ? submit : undefined))
    }
    if (own.stopped) return
    if (submit && pending === submit) void followRuns(submit)
    return runsOf(started)
  } finally {
    inside = outer
  }
}

function resetFields(names?: NamePath[]) {
  const list = pick(names)
  // The values that the submit checks are gone, so it ends without an event.
  const effective = names === undefined || list.length > 0
  if (effective) cancelSubmit('cancelled')
  if (names === undefined) sent = undefined
  list.forEach((field) => (serverErrors.delete(field), field.reset()))
  if (effective) release(list)
}

/**
 * Answers the `validate()` calls that wait for one of these fields: their rules checked values that are gone. When no check of another
 * field waits, the cycle is over; the rules of the old checks can still run, so what they do next is counted on.
 */
function release(list: FormFieldEntry[]) {
  for (const [check, field] of waiting) if (list.includes(field)) check.released = true
  if ([...waiting.keys()].every((check) => check.released)) cycle = waiting.size ? newCycle((cycle?.restarts ?? 0) + 1) : undefined
  for (const call of calls) if (call.fields.some((field) => list.includes(field))) call.end()
}
const clearValidate = (names?: NamePath[]) => pick(names).forEach((field) => (serverErrors.delete(field), field.clear()))

const fieldElement = (name?: NamePath) => {
  const field = pick(name === undefined ? undefined : [name])[0]
  const id = field?.id()
  return (id && document.getElementById(id)) || field?.el()
}

function scrollToField(name: NamePath, options: ScrollIntoViewOptions = {}) {
  fieldElement(name)?.scrollIntoView({ block: 'nearest', ...options })
}

/** The part of an item that holds its control, so a button in the label is not taken for it. */
const controlPart = (el?: Element) => el?.querySelector('[data-part="control-input"]') ?? el

// Error summary. It shows after a failed submit, follows the items as they are fixed, and is gone when none is left.
const config = useIspaConfig()
const summaryId = useId()
const failed = ref(false)
const heading = ref<HTMLElement>()
const root = ref<HTMLFormElement>()

/** The control of a field: the element with the item's id, else the first thing in the item that takes the focus. */
function controlOf(entry: FormFieldEntry): HTMLElement | undefined {
  const byId = entry.id() ? document.getElementById(entry.id()!) : null
  if (byId) return byId
  const el = entry.el()
  return focusTarget(controlPart(el)) ?? el
}
/** The id a summary link points at: the item's own id when a control has it, else one made from the form name and the path. */
function targetId(entry: FormFieldEntry): string {
  const own = entry.id()
  return own && document.getElementById(own) ? own : `${props.name || 'ispa-form'}-${entry.path()}`
}
/** Document order, as the person reads the form. */
const inOrder = (list: FormFieldEntry[]) =>
  list.sort((a, b) => {
    const [x, y] = [a.el(), b.el()]
    return x && y && x !== y ? (x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1) : 0
  })
const summary = computed(() => {
  if (!props.errorSummary || !failed.value) return []
  return inOrder([...fields.values()].filter((entry) => entry.errors()[0]))
    .map((entry) => ({ key: entry.path(), label: entry.label(), message: entry.errors()[0]!, href: `#${targetId(entry)}`, entry }))
})

/** A summary link: give the control an id if it has none, show it (open its panel or tab), then focus it. */
function goTo(row: { entry: FormFieldEntry; href: string }, event: Event) {
  event.preventDefault()
  const control = controlOf(row.entry)
  if (!control) return
  if (!control.id) control.id = row.href.slice(1)
  requestReveal(control)
  void nextTick(() => (focusTarget(control) ?? control).focus())
}

/**
 * What the last `finish` handed over, until the form is submitted again or reset: the object itself, by which `setFieldErrors` knows an answer to
 * it, what was checked, and where the focus was.
 */
let sent: (Moment & { values: object; focus: Element | null }) | undefined
/** Every object that a `finish` of this form gave. */
const handedOver = new WeakSet<object>()
const edited = (field: FormFieldEntry, noted: unknown) => differs(noted, () => getValue(props.model, field.name()))

function momentOf(checked: Moment['checked']): Moment {
  return { model: toRaw(props.model), plain: plainValues(props.model), checked, rows: rowsOf(props.model, [...checked.values()].map(({ name }) => name)) }
}

/**
 * The model is another object, with other values: a page that shows another record in the same form. A page can also make a new model at
 * each render, and then the values are the same, or at each edit, which only an `id` tells. An `id` that differs is seen by `sameRows`.
 */
function otherRecord({ model, plain, checked }: Moment): boolean {
  if (toRaw(props.model) === model) return false
  const now = plainValues(props.model)
  if (plain.id !== undefined && plain.id !== null) return !Object.is(plain.id, now.id)
  return Object.keys({ ...plain, ...now }).some((key) => !Object.is(plain[key], now[key])) || pick().some((field) => checked.has(field) && edited(field, checked.get(field)!.noted))
}

const momentNow = () => momentOf(new Map(pick().map((field) => [field, valueNow(field)])))

/** Looks at the form as it is now, and tells whether one of these fields still holds the value, in the row and the record, that it had. `exact`: see `sameRows`. */
function lookAt(asked: FormFieldEntry[], exact = false) {
  const here = new Set(fields.values())
  const rows = rowsOf(props.model, asked.map((field) => field.name()))
  const others = new Map<Moment, boolean>()
  return (field: FormFieldEntry, was: Pick<Checked, 'name' | 'noted'>, before: Rows, moment: Moment): boolean => {
    if (!here.has(field) || edited(field, was.noted) || !sameRows(before, was.name, rows, field.name(), exact)) return false
    if (!others.has(moment)) others.set(moment, otherRecord(moment))
    return !others.get(moment)
  }
}

// An error is about one value of one row, so it goes when its field has another one, whoever wrote it. After the render: a row that moved has its
// new name then.
watch(
  () => {
    if (!serverErrors.size) return []
    void edits.value
    const holds = lookAt([...serverErrors.keys()])
    return [...serverErrors].filter(([field, error]) => !holds(field, error, error.rows, error.moment))
  },
  (gone) => {
    for (const [field] of gone) serverErrors.delete(field)
    for (const [, error] of gone) {
      // The page moved rows just before it gave the errors: after the render the field of that name is another one. A later change is no reason to
      // give the error to another field.
      if (!error.fresh) continue
      const named = (byName.value.get(nameKey(error.name)) ?? []).map(({ field }) => field).filter((field) => !serverErrors.has(field))
      const holds = lookAt(named, true)
      for (const field of named) if (holds(field, error, error.rows, error.moment)) serverErrors.set(field, error)
    }
    if (!serverErrors.size) return
    // Compared with those of the last look, because a page can replace its rows or its model by copies again and again.
    const rows = rowsOf(props.model, [...serverErrors.keys()].map((field) => field.name()))
    let renewed: Moment | undefined
    for (const [field, error] of serverErrors) {
      if (error.moment.model !== toRaw(props.model)) error.moment = renewed ??= momentNow()
      Object.assign(error, { name: field.name(), rows, fresh: false })
    }
  },
  { flush: 'post' },
)

const warn = (text: string) => {
  try {
    if (process.env.NODE_ENV === 'development') console.warn(`[ispa-element] IForm: ${text}`)
  } catch {
    // A page without a bundler has no `process`.
  }
}

/**
 * Shows errors that no rule found, such as those of a 422 answer, at the fields of these names, and focuses the first of them.
 *
 * An error goes when the value of its field changes, and never holds up a submit. The call replaces what an earlier one gave to the same fields
 * and leaves the others.
 *
 * @param errors Messages by field name: `{ title: ['Taken'], 'rows.0.price': 'Too low' }`. An empty list clears those of a field.
 * @param values The object that `finish` gave, itself and not a copy, nor the object of `validate()`. Errors for values that the form sees to be
 * no longer in it are then not shown. It knows another record in the same model by its `id` only: call `resetFields()` before you write one.
 * Without `values` every error is taken as one about the values of now.
 * @returns What is not shown, for the page to tell: `unknown`, whose names no field had, and `stale`, which came too late.
 * @example
 * const { unknown, stale } = form.value.setFieldErrors(body.errors, values)
 */
function setFieldErrors(errors: FieldErrors | null | undefined, values?: Record<string, unknown>): FieldErrorsResult {
  const unknown: Array<[string, string[]]> = []
  const stale: Array<[string, string[]]> = []
  const shown = new Set<ServerError>()
  if (!errors) warn('setFieldErrors() got no errors, so it shows none. Tell the person in another way that it failed.')
  const answered = values && sent?.values === toRaw(values) ? sent : undefined
  if (values && !answered && !handedOver.has(toRaw(values))) warn('setFieldErrors() got values that finish of this form did not give, such as a copy or the object of validate(), and shows nothing. Pass the object of finish itself.')
  // A row can have another index now, so an answer is read with the names that were sent.
  const names = new Map<string, FormFieldEntry[]>()
  for (const [field, { name }] of answered?.checked ?? []) names.set(nameKey(name), [...(names.get(nameKey(name)) ?? []), field])
  const holds = answered && lookAt([...answered.checked.keys()])
  let moment: Moment | undefined
  for (const [key, given] of Object.entries(errors ?? {})) {
    const messages = ([] as string[]).concat(given ?? []).filter(Boolean)
    const named = values ? names.get(key) : byName.value.get(key)?.map(({ field }) => field)
    if (!named && (!values || answered)) {
      if (messages.length) unknown.push([key, messages])
      continue
    }
    const current = (named ?? []).filter((field) => !holds || holds(field, answered!.checked.get(field)!, answered!.rows, answered!))
    if (!current.length && messages.length) stale.push([key, messages])
    for (const field of current) {
      if (!messages.length) {
        serverErrors.delete(field)
        continue
      }
      moment ??= momentNow()
      const error = { ...valueNow(field), errors: messages, moment, rows: moment.rows, fresh: !values }
      serverErrors.set(field, error)
      shown.add(error)
    }
  }
  if (unknown.length) warn(`setFieldErrors() got errors for names that no field has: ${unknown.map(([key]) => `"${key}"`).join(', ')}. They are in \`unknown\` of its result; show them elsewhere.`)
  if (shown.size) {
    failed.value = true
    const from = answered ? answered.focus : document.activeElement
    const focus = () => mayFocus(from, answered) && focusErrors(shown)
    // After the render, because a page often enables the form again after this call.
    void nextTick(() => {
      // No control of a disabled form takes the focus: it waits until the page has enabled the form.
      if (props.disabled && !heading.value) watch(() => props.disabled, focus, { once: true, flush: 'post' })
      else focus()
    })
  }
  return { unknown: Object.fromEntries(unknown), stale: Object.fromEntries(stale) }
}

/** The name and the value of a field now. A value that cannot be read is like no other. */
function valueNow(field: FormFieldEntry): Pick<Checked, 'name' | 'noted'> {
  const name = field.name()
  try {
    return { name, noted: noteValue(getValue(props.model, name)) }
  } catch {
    return { name, noted: Symbol() }
  }
}

/**
 * Nobody works elsewhere, so the focus can move to an error: it is where it was, at the submit or at the call, or nowhere, or in the form. Not
 * when a field was edited since the submit or holds text that is still being typed, nor in a field that came after it, whose edits are not known.
 */
function mayFocus(from: Element | null, answered?: Moment): boolean {
  const active = document.activeElement
  if (active && active !== from && active !== document.body && !root.value?.contains(active)) return false
  return !answered || pick().every((field) => !field.typing?.() && (answered.checked.has(field) ? !edited(field, answered.checked.get(field)!.noted) : active === from || !field.el()?.contains(active)))
}

/** The heading of the summary, or else the first of the fields. Errors that have gone since do not count, nor those of a form that is gone. */
function focusErrors(errors: Set<ServerError>) {
  const left = pick().filter((field) => errors.has(serverErrors.get(field)!))
  if (left.length && heading.value) heading.value.focus()
  else void showFirst(left)
}

/** Those that are on the page, in its order. One that `KeepAlive` holds back is not. */
const onPage = (list: FormFieldEntry[]) => inOrder(list.filter((field) => field.el()?.isConnected !== false))

/** The first of these fields, in the order of the page, that takes the focus. False when none did. */
function focusFirst(list: FormFieldEntry[]): boolean {
  const before = document.activeElement
  return onPage(list).some((field) => {
    if (field.focusHeld?.()) return true
    const target = focusTarget(controlPart(controlOf(field)))
    target?.focus()
    return !!target && (target === document.activeElement || before !== document.activeElement)
  })
}

/**
 * Focuses the first of these fields. When none takes the focus, all of them are out of sight, in a closed panel or a tab that is not shown, and the
 * person would see nothing happen: then the first one that can be shown is, as by a link of the summary.
 */
async function showFirst(list: FormFieldEntry[]) {
  if (focusFirst(list)) return
  for (const field of onPage(list)) {
    const control = controlOf(field)
    if (!control) continue
    requestReveal(control)
    await nextTick()
    if (focusFirst([field])) return
  }
}

/** The fields that show an error now, in the order of the page, and who found it. Read in a computed, it follows them. */
function getFieldErrors(names?: NamePath[]): ShownFieldError[] {
  return inOrder(pick(names).filter((field) => field.errors().length)).map((field) => {
    const errors = field.errors()
    // An item shows the very list that it got from here when no rule refuses its value.
    return { name: [...field.name()], errors: [...errors], source: errors === serverErrors.get(field)?.errors ? 'server' : 'rule' }
  })
}

function endSubmit() {
  clearTimeout(pending?.timer)
  clearTimeout(pending?.pause)
  pending?.values?.end()
  pending = undefined
  if (atRest()) cycle = undefined
}

/** Ends the submit that waits, without an event. A field whose check it still waited for is no longer shown as being checked. */
function cancelSubmit(cause: SubmitEndCause) {
  if (!pending) return
  const { checked } = pending
  endSubmit()
  checked?.forEach(({ result }, field) => !result && field.cancel?.())
  props.submitEnded?.({ cause })
}
onBeforeUnmount(() => {
  cancelSubmit('cancelled')
  release(pick())
})

/**
 * The submit answers from these runs, the newest of every field, as soon as all of them have answered; a newer
 * `validate()` replaces those of its fields, and nobody waits for the replaced ones.
 *
 * When a value differed since the round began, whoever wrote it, a rule may have read it beside older values, also when it is back. When
 * a field came or has another name, it was not checked. Neither `finish` nor a refusal would be true then: the submit starts a new round.
 */
function followRuns(submit: Submit): Promise<RunResults> {
  const checked = (submit.checked = new Map(submit.checked))
  const current = () => pending === submit && submit.checked === checked
  const runs = runsOf(checked.values())
  runs.then(
    (results) => {
      // While the submit waits for the values to rest, the next round is certain.
      if (!current() || submit.pause !== undefined) return
      const errorFields = failedFields(results)
      let values: Record<string, unknown>
      let moment: Moment
      try {
        const written = submit.values!.changed()
        if (written.length || fieldsDiffer(checked)) return nextRound(submit, written)
        values = checkedValues(checked)
        moment = momentOf(checked)
      } catch (error) {
        return failSubmit(submit, error)
      }
      if (errorFields.length) return refuseSubmit({ values, errorFields, outOfDate: false })
      endSubmit()
      failed.value = false
      // The server judges these values again and may accept the same ones now.
      serverErrors.clear()
      sent = { ...moment, values, focus: document.activeElement }
      handedOver.add(values)
      emit('finish', values)
    },
    (error) => current() && refuseSubmit(error),
  )
  return runs
}

/** Checks everything again: at once, or when the values are at rest. `written`: the fields that changed. */
function nextRound(submit: Submit, written: FormFieldEntry[]) {
  submit.stale = true
  if (++submit.again > MAX_ROUNDS) return stopCycle((cycle ??= newCycle()), 'rounds', written)
  const start = () => {
    // The calls of the round before have ended with it.
    cycle = newCycle(cycle?.restarts)
    startRound(submit)
    if (pending === submit) void followRuns(submit)
  }
  const late = submit.again - FREE_ROUNDS - 1
  if (late < 0) return start()
  if (submit.waited >= MAX_WAIT) return stopCycle((cycle ??= newCycle()), 'wait', written)
  // The time before was too short for the one who writes.
  if (submit.disturbed) Object.assign(submit, { rest: Math.min(MAX_QUIET, submit.rest * 2), disturbed: false })
  const took = Math.min(MAX_REST, Date.now() - submit.began)
  // A little more each time, or values that are written in step with the rounds would never be written in between.
  const part = (Math.max(submit.rest, took) * (1 + late / 10)) / PARTS
  const rest = (left: number) => {
    submit.pause = setTimeout(() => {
      try {
        submit.waited += part
        const typed = submit.values!.changed()
        if (!typed.length) return left > 1 ? rest(left - 1) : start()
        Object.assign(submit, { again: FREE_ROUNDS, disturbed: true })
        if (submit.waited >= MAX_WAIT) return stopCycle((cycle ??= newCycle()), 'wait', typed)
        followFields(submit)
        rest(PARTS)
      } catch (error) {
        failSubmit(submit, error)
      }
    }, part)
  }
  followFields(submit)
  rest(PARTS)
}

/**
 * The values as they were checked, in a new object. They come from the note and not from what the rules got, which a rule can have changed, or
 * can still change when the time is up. `anyway`: a value that cannot be copied is handed over as it is, or left out.
 */
function checkedValues(checked: Iterable<[unknown, Pick<Checked, 'name' | 'noted'>]>, anyway = false) {
  const values: Record<string, unknown> = {}
  for (const [, { name, noted }] of checked) {
    try {
      place(values, name, copyOf(noted))
    } catch (error) {
      if (!anyway) throw error
    }
  }
  return values
}

/** The submit cannot go on, because something in it threw: a getter or a `format()` in a value. The page still hears that it ended. */
function failSubmit(submit: Submit, error: unknown) {
  // It has ended already, so this is an error of the page, in its handler of the event.
  if (pending !== submit) throw error
  console.error('[ispa-element] IForm: a submit was stopped, because the values could not be read or compared.', error)
  submit.checked ??= new Map()
  giveUp('error', { outOfDate: true, values: readableValues() })
}

/** What can be read of the values now. */
function readableValues() {
  const values: Record<string, unknown> = {}
  for (const field of pick()) {
    try {
      place(values, field.name(), copyOf(noteValue(getValue(props.model, field.name()))))
    } catch {
      // The console names the error.
    }
  }
  return values
}

function refuseSubmit(info: ValidateErrorInfo) {
  endSubmit()
  emit('finishFailed', info)
  // A submit that ran out of time may have found nothing; the summary does not wait for a later error then.
  failed.value = info.errorFields?.length !== 0
  if (props.errorSummary && info.errorFields?.length) {
    // The box lists the fields; the focus goes to its heading, which a screen reader reads first.
    void nextTick(() => heading.value?.focus())
    return
  }
  // The operator lands on the first field to fix, as the page shows them: one that came later can stand above the others.
  void showFirst(pick((info.errorFields ?? []).map(({ name }) => name)))
}

/** Ends the submit that waits with a `finishFailed`: it names what was refused so far, out of date when a value has changed since, and the checks that have not answered are ended. */
function giveUp(cause: SubmitEndCause, why: Partial<ValidateErrorInfo>) {
  const checked = pending?.checked
  if (!checked) return
  const outOfDate = !!pending!.stale || !!pending!.values?.changed().length
  const values = why.values ?? checkedValues(checked, true)
  cancelSubmit(cause)
  const errorFields = failedFields([...checked.values()].flatMap(({ result }) => result ?? []))
  refuseSubmit({ errorFields, outOfDate, ...why, values })
}
// A longer delay overflows the timer of the browser, which then fires at once.
const MAX_DELAY = 2 ** 31 - 1

function onSubmit(event: Event) {
  event.preventDefault()
  event.stopPropagation()
  cancelSubmit('superseded')
  // An answer to the submit before is too late from now on. Its errors stay until this one passes the rules: when they refuse it, no server is asked.
  sent = undefined
  // A submit that leaves no field first: what is typed is read now, before anybody looks at the model.
  pick().forEach((field) => field.settle?.())
  const submit: Submit = (pending = { again: 0, began: 0, rest: QUIET, waited: 0 })
  emit('submit', event)
  // The handler reset the form, or submitted it again.
  if (pending !== submit) return
  if (!props.model) return (serverErrors.clear(), cancelSubmit('cancelled'))
  // A rule can submit the form too, so a submit that starts while checks wait is counted in the cycle.
  cycle = newCycle(waiting.size ? (cycle?.restarts ?? 0) + 1 : 0)
  if (cycle.restarts > MAX_VALIDATIONS || running.length >= MAX_REPEATS) {
    try {
      submit.checked = new Map(pick().map((field) => [field, note(field, submit)]))
    } catch (error) {
      return failSubmit(submit, error)
    }
    return stopCycle(cycle)
  }
  startRound(submit)
  // A rule reset the form, or submitted it again: this submit has ended, and no clock starts.
  if (pending !== submit) return
  latest = followRuns(submit)
  const limit = props.submitTimeout
  if (limit && limit > 0 && limit <= MAX_DELAY) submit.timer = setTimeout(() => giveUp('timeout', { reason: 'timeout' }), limit)
}

// The fieldset (display: contents) sits between the form and its items, so a page class that styles the form's
// children (space-y-*, divide-*, *: variants, an i-box's last-child rule) goes on the fieldset as well, where the items
// are its children, as they were the 0.x form's.
const attrs = useAttrs()
const childClasses = computed(() =>
  normalizeClass(attrs.class)
    .split(/\s+/)
    .filter((c) => /(^|:)(space-[xy]-|divide-)|^\*{1,2}:/.test(c) || c === 'i-box')
    .join(' '),
)

// The root takes the form text (14px, line height 1.5714 as a ratio, 22px) at zero specificity, so a page class wins.
defineExpose({ validate: validateFields, validateFields, resetFields, clearValidate, scrollToField, getFieldsValue, setFieldErrors, getFieldErrors })
</script>

<template>
  <form ref="root" class="i-form [:where(&)]:text-sm/[1.5714285714285714] [:where(&)]:text-ink" :class="layout === 'inline' ? 'flex flex-wrap' : ''" @submit="onSubmit">
    <section
      v-if="summary.length"
      class="mb-6 w-full rounded-lg bg-danger-soft p-4 text-sm text-danger-ink inset-ring inset-ring-danger/30"
      :aria-labelledby="`${summaryId}-title`"
      data-part="summary"
    >
      <h2 :id="`${summaryId}-title`" ref="heading" tabindex="-1" class="text-sm font-semibold outline-offset-4" data-part="summary-title">{{ config.t('ispa.form.error-summary', 'Please fix these fields') }}</h2>
      <ul class="mt-2 list-disc space-y-1 ps-5">
        <li v-for="row in summary" :key="row.key">
          <a :href="row.href" class="font-medium underline underline-offset-2" data-part="summary-link" @click="goTo(row, $event)">{{ row.label }}</a>: {{ row.message }}
        </li>
      </ul>
    </section>
    <!-- `display: contents` keeps the layout; a disabled fieldset disables every native control inside. -->
    <fieldset class="contents" :class="childClasses" :disabled="disabled"><slot /></fieldset>
  </form>
</template>
