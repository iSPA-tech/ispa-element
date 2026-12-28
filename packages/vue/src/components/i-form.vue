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
import { computed, nextTick, normalizeClass, onBeforeUnmount, provide, ref, shallowReactive, useAttrs, useId, type PropType } from 'vue'
import { useIspaConfig } from '../config'
import { FORM, type FormCol, type FormFieldEntry, type FormLayout, type LabelSpacing, type SubmitEndCause, type ValidateErrorInfo } from '../form-context'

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
  register: (key, entry) => fields.set(key, entry),
  unregister: (key) => fields.delete(key),
})

/** `undefined` is every field; otherwise a list of names, each a string or a path. */
const toNameList = (names?: NamePath | NamePath[]): NameSegment[][] | undefined =>
  names === undefined ? undefined : (Array.isArray(names) ? names : [names]).map((name) => toNamePath(name as NamePath))
const pick = (names?: NamePath[]) => {
  const list = toNameList(names)
  const all = [...fields.values()]
  return list ? all.filter((field) => list.some((name) => nameKey(name) === nameKey(field.name()))) : all
}

/** The values at these names, in a new object of the model's shape. */
function getFieldsValue(names?: NamePath[]): Record<string, unknown> {
  const list = toNameList(names) ?? [...fields.values()].map((field) => field.name())
  const out: Record<string, unknown> = {}
  for (const name of list) setValue(out, name, cloneValue(getValue(props.model, name)))
  return out
}

type FieldRun = ReturnType<FormFieldEntry['validate']>
type RunResults = Awaited<FieldRun>[]
let latest: Promise<RunResults> | undefined
/**
 * The value a field had when its run started. `run` is missing when it has no rules; `result` until the run has answered.
 * `model` is what the model held then, also when a rule changed `value` in place. `queued`: its round has not come to it yet.
 * `inside` is the cycle in which a `validate()` started it while other checks waited, so maybe one of their rules did.
 */
type Checked = { name: NameSegment[]; value: unknown; model?: unknown; queued?: boolean; inside?: Cycle; run?: FieldRun; result?: Awaited<FieldRun> }
/**
 * One submit, from its event to its answer. `checked` holds the newest run of each field and is missing until the submit starts its own;
 * all its values are those that the model held at one moment, the start of the newest `round`. `again` counts the rounds that were needed
 * because a value had changed when all checks had answered.
 */
type Submit = { checked?: Map<FormFieldEntry, Checked>; round?: symbol; again: number; timer?: ReturnType<typeof setTimeout> }
// The submit that waits for an answer. A newer submit, a reset and an unmount end it; what its runs find later is then ignored.
let pending: Submit | undefined
const runsOf = (checked: Iterable<Checked>) => Promise.all([...checked].flatMap(({ run }) => run ?? []))

/**
 * One logical validation cycle: what one submit, or one `validate()` of the page, causes. It lasts until no submit and no check of the
 * form waits any more (`atRest`), so it also holds what a rule starts after an `await`: the check of that rule still waits then. A browser
 * cannot tell who calls after an `await`, so a call of the page in that time belongs to the cycle too, and the limits are far above
 * what a page does.
 * `counts`: how often each field was named. `inside`: the checks that such calls started and that wait. `look`: the share of the limit
 * at which the values are looked at next, `seen` what they were then. `rounds`: what calls caused in a submit. `restarts`: the submits and
 * resets while older checks still waited.
 */
type Cycle = { counts: Map<FormFieldEntry, number>; validations: number; inside: number; look: number; seen?: Map<FormFieldEntry, unknown>; rounds: number; restarts: number; stopped?: boolean }
let cycle: Cycle | undefined
/** The checks that have not answered, also those that newer ones replaced: a rule in one of them can still call `validate()`. */
const waiting = new Map<Checked, FormFieldEntry>()
/** The waiting checks of fields that were reset. Their rules may still run, but nothing waits for them. */
const released = new WeakSet<Checked>()
/** The fields whose rules run at this moment, each started at once by a rule of the one before it. */
const running: FormFieldEntry[] = []
/** The cycle for which `validate()` starts checks at this moment, when others waited. */
let inside: Cycle | undefined
/** The `validate()` calls that have not answered their caller. `end` rejects one as out of date. */
const calls = new Set<{ fields: FormFieldEntry[]; end: () => void }>()
const atRest = () => !waiting.size && !pending

const failedFields = (results: RunResults) => results.filter((r) => r.errors.length).map(({ name, errors, warnings }) => ({ name, errors, warnings }))

/** What the model holds for a field now. A submit hands over what was checked, so its rules get a copy that nobody else changes; `validate()` alone checks the model. */
function note(field: FormFieldEntry, submit?: Submit): Checked {
  const name = field.name()
  const value = getValue(props.model, name)
  if (!submit) return { name, value }
  const model = cloneValue(value)
  return { name, value: cloneValue(model), model }
}

/** Starts the rules of one field. A submit takes the run as its newest of that field, with the value that its round noted. */
function startRun(field: FormFieldEntry, submit?: Submit, started = note(field, submit)): Checked {
  started.queued = false
  // Before the rules start: one of them can reset the form or validate a field itself.
  submit?.checked?.set(field, started)
  if (field.hasRules()) {
    waiting.set(started, field)
    if (inside) (started.inside = inside).inside++
    const answered = (result?: Awaited<FieldRun>) => {
      started.result = result
      waiting.delete(started)
      if (started.inside) started.inside.inside--
      if (atRest()) cycle = undefined
    }
    running.push(field)
    try {
      started.run = field.validate(undefined, started.value)
    } finally {
      running.pop()
    }
    started.run.then(answered, () => answered())
  }
  return started
}

/** The same content, for what `cloneValue` copies, to its full depth; anything else is the same when it is the same object. */
function sameValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true
  if (a instanceof Date && b instanceof Date) return Object.is(a.getTime(), b.getTime())
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false
  const kind = Object.getPrototypeOf(a)
  if (kind !== Object.getPrototypeOf(b) || (kind !== Object.prototype && !Array.isArray(a))) return false
  const [x, y] = [a as Record<string, unknown>, b as Record<string, unknown>]
  const keys = Object.keys(x)
  return keys.length === Object.keys(y).length && keys.every((key) => key in y && sameValue(x[key], y[key]))
}

/** The model holds something else than what was noted. A getter that makes a new object at each read always differs, so that is no change. */
function moved({ name, model }: Checked): boolean {
  const now = getValue(props.model, name)
  return !sameValue(model, now) && sameValue(now, getValue(props.model, name))
}

/**
 * One check of all these fields for the submit; it replaces everything the submit held. A rule that runs at once can end the submit or
 * cause a newer round, and this one then starts nothing more.
 */
function startRound(submit: Submit, list: FormFieldEntry[]) {
  const round = (submit.round = Symbol())
  submit.checked = new Map(list.map((field) => [field, { ...note(field, submit), queued: true }]))
  for (const [field, checked] of [...submit.checked]) {
    startRun(field, submit, checked)
    if (pending !== submit || submit.round !== round) return
  }
}
/** The fields to check again. One that is gone cannot be; `finish` does not hand over its old value. */
const again = (submit: Submit, named: FormFieldEntry[] = []) => pick().filter((field) => submit.checked!.has(field) || named.includes(field))

// More than a person or a page causes. MAX_REPEATS: validations of a field while no value of the form changes, rounds of a submit because a
// value had changed at the end of the one before, and calls that rules make inside each other at once, which also fill the stack.
// MAX_VALIDATIONS: all calls of `validate()` in a cycle, the rounds that they cause in a submit, and submits and resets while checks wait.
const MAX_REPEATS = 100
const MAX_VALIDATIONS = 1000

const newCycle = (restarts = 0): Cycle => ({ counts: new Map(), validations: 0, inside: 0, look: 0.5, rounds: 0, restarts })

/**
 * Takes a `validate()` of these fields into the cycle that runs, or starts one. False when it must not run: it would go on for ever.
 *
 * A cycle comes back to a field because of that field. Many fields that validate one shared field do not, so the limits grow with the
 * fields that a call leaves out: only those can have made it without coming back. A call that names every field always comes back.
 */
function joinCycle(chosen: FormFieldEntry[]): boolean {
  const alone = atRest()
  if (!cycle || (alone && !cycle.restarts)) cycle = newCycle()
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
  // Ten calls of each other field, shared by the fields of the call so that the rules that run stay few, and one at least.
  const share = most / (MAX_REPEATS + others * Math.max(1, 10 / named))
  // A chain through all fields, each of which validates the next one at once, makes half the square of their number.
  const all = MAX_VALIDATIONS + (others * (10 + fields.size / 2)) / named
  let endless = ++cycle.validations > all || cycle.restarts > MAX_VALIDATIONS
  // The calls inside each other are known exactly.
  endless ||= running.length >= MAX_REPEATS - 1 && chosen.some((field) => running.includes(field))
  if (!endless && share >= cycle.look) {
    // The values are looked at only here, twice before the limit. When one has changed, somebody works in the form.
    const seen = new Map(pick().map((field) => [field, cloneValue(getValue(props.model, field.name()))]))
    endless = !!cycle.seen && [...seen].every(([field, value]) => sameValue(value, cycle!.seen!.get(field)))
    Object.assign(cycle, { seen, look: share + 0.5 })
  }
  if (endless) stopCycle(cycle)
  return !endless
}

/**
 * Ends a cycle that would go on for ever. The validation that reached the limit starts no rule; it and every call that still waits
 * are answered as out of date, the submit gives up, and no field stays busy. Until the checks that wait have answered, or the next submit
 * or reset, more calls are refused in the same way, because they can come from the same rules. `written`: the fields whose new values
 * caused it, when no call did.
 */
function stopCycle(ended: Cycle, written: FormFieldEntry[] = []) {
  try {
    if (process.env.NODE_ENV === 'development') {
      const most = Math.max(0, ...ended.counts.values())
      const repeated = written.length ? written : pick().filter((field) => (ended.counts.get(field) ?? 0) >= Math.max(1, most / 2))
      const names = new Set((repeated.length ? repeated : [...waiting.values()]).map((field) => `"${nameKey(field.name())}"`))
      console.warn(`[ispa-element] IForm: a validation that never ends was stopped. Rules keep calling validate(), submitting the form or writing new values, again and again for: ${[...names].join(', ')}. Let a rule validate another field only when that field does not validate it back, and write a value only when it differs.`)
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
  const chosen = pick(names)
  const result = new Promise<Record<string, unknown>>((resolve, reject) => {
    const refuse = (errorFields: ValidateErrorInfo['errorFields'], outOfDate: boolean) => reject({ values: getFieldsValue(names), errorFields, outOfDate } satisfies ValidateErrorInfo)
    // The rules of a stopped cycle can call thousands of times more, and nobody looks at the values then: they are copied when somebody does.
    if (cycle?.stopped) {
      let values: Record<string, unknown> | undefined
      return reject({ get values() { return (values ??= getFieldsValue(names)) }, errorFields: [], outOfDate: true } satisfies ValidateErrorInfo)
    }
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
        const errorFields = failedFields(results)
        if (!errorFields.length && latest === run) resolve(getFieldsValue(names))
        else refuse(errorFields, latest !== run)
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
    const round = !!submit && (!named || chosen.some((field) => submit.checked!.has(field) && moved(submit.checked!.get(field)!)))
    if (round) {
      // A round comes back to every field, also to those whose rules run at this moment.
      if (++own.rounds > MAX_VALIDATIONS || running.length >= MAX_REPEATS - 1) return void stopCycle(own)
      startRound(submit, named ? again(submit, chosen) : chosen)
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
  list.forEach((field) => field.reset())
  if (effective) release(list)
}

/**
 * Answers the `validate()` calls that wait for one of these fields: their rules checked values that are gone. When no check of another
 * field waits, the cycle is over; the rules of the old checks can still run, so what they do next is counted on.
 */
function release(list: FormFieldEntry[]) {
  for (const [checked, field] of waiting) if (list.includes(field)) released.add(checked)
  if ([...waiting.keys()].every((checked) => released.has(checked))) cycle = waiting.size ? newCycle((cycle?.restarts ?? 0) + 1) : undefined
  for (const call of calls) if (call.fields.some((field) => list.includes(field))) call.end()
}
const clearValidate = (names?: NamePath[]) => pick(names).forEach((field) => field.clear())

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

/** Focus the control of a field: its element by id, or the first thing in the item that takes the focus. */
function focusField(name: NamePath) {
  focusTarget(controlPart(fieldElement(name)))?.focus()
}

// Error summary. It shows after a failed submit, follows the items as they are fixed, and is gone when none is left.
const config = useIspaConfig()
const summaryId = useId()
const failed = ref(false)
const heading = ref<HTMLElement>()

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
const summary = computed(() => {
  if (!props.errorSummary || !failed.value) return []
  return [...fields.values()]
    .map((entry) => ({ entry, message: entry.errors()[0] }))
    .filter((row): row is { entry: FormFieldEntry; message: string } => !!row.message)
    // Document order, as the person reads the form.
    .sort((a, b) => {
      const [x, y] = [a.entry.el(), b.entry.el()]
      return x && y && x !== y ? (x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1) : 0
    })
    .map(({ entry, message }) => ({ key: entry.path(), label: entry.label(), message, href: `#${targetId(entry)}`, entry }))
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

function endSubmit() {
  clearTimeout(pending?.timer)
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
 * The values are compared with the model then, once for each round. When one has changed, whoever wrote it, a rule may have read it beside
 * older values, so neither `finish` nor a refusal would be true: the submit checks all its fields again, with the values of now.
 */
function followRuns(submit: Submit): Promise<RunResults> {
  const checked = (submit.checked = new Map(submit.checked))
  const current = () => pending === submit && submit.checked === checked
  const runs = runsOf(checked.values())
  runs.then(
    (results) => {
      if (!current()) return
      const written = [...checked].flatMap(([field, one]) => (moved(one) ? field : []))
      if (written.length) {
        if (++submit.again > MAX_REPEATS) return stopCycle((cycle ??= newCycle()), written)
        // The calls of the round before have ended with it.
        cycle = newCycle(cycle?.restarts)
        startRound(submit, again(submit))
        if (pending === submit) void followRuns(submit)
        return
      }
      const errorFields = failedFields(results)
      if (errorFields.length) return refuseSubmit({ values: checkedValues(checked), errorFields, outOfDate: false })
      endSubmit()
      failed.value = false
      emit('finish', checkedValues(checked))
    },
    (error) => current() && refuseSubmit(error),
  )
  return runs
}

/** The values as they were checked, in a new object: a rule that still runs when the time is up must not change what was handed over. */
function checkedValues(checked: Map<FormFieldEntry, Checked>) {
  const values: Record<string, unknown> = {}
  for (const { name, value } of checked.values()) setValue(values, name, cloneValue(value))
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
  // The operator lands on the first field to fix.
  if (info.errorFields?.length) focusField(info.errorFields[0]!.name)
}

/** Ends the submit that waits with a `finishFailed`: it names what was refused so far, out of date when a value has changed since, and the checks that have not answered are ended. */
function giveUp(cause: SubmitEndCause, why: Partial<ValidateErrorInfo>) {
  const checked = pending?.checked
  if (!checked) return
  cancelSubmit(cause)
  const errorFields = failedFields([...checked.values()].flatMap(({ result }) => result ?? []))
  refuseSubmit({ values: checkedValues(checked), errorFields, outOfDate: [...checked.values()].some(moved), ...why })
}
// A longer delay overflows the timer of the browser, which then fires at once.
const MAX_DELAY = 2 ** 31 - 1

function onSubmit(event: Event) {
  event.preventDefault()
  event.stopPropagation()
  cancelSubmit('superseded')
  const submit: Submit = (pending = { again: 0 })
  emit('submit', event)
  // The handler reset the form, or submitted it again.
  if (pending !== submit) return
  if (!props.model) return cancelSubmit('cancelled')
  // A rule can submit the form too, so a submit that starts while checks wait is counted in the cycle.
  cycle = newCycle(waiting.size ? (cycle?.restarts ?? 0) + 1 : 0)
  if (cycle.restarts > MAX_VALIDATIONS || running.length >= MAX_REPEATS) {
    submit.checked = new Map(pick().map((field) => [field, note(field, submit)]))
    return stopCycle(cycle)
  }
  startRound(submit, pick())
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
defineExpose({ validate: validateFields, validateFields, resetFields, clearValidate, scrollToField, getFieldsValue })
</script>

<template>
  <form class="i-form [:where(&)]:text-sm/[1.5714285714285714] [:where(&)]:text-ink" :class="layout === 'inline' ? 'flex flex-wrap' : ''" @submit="onSubmit">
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
