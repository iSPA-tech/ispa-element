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
import { computed, effectScope, nextTick, normalizeClass, onBeforeUnmount, provide, ref, shallowReactive, useAttrs, useId, watch, type EffectScope, type PropType } from 'vue'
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
 * `reruns` counts, in a row, the rounds that this field caused by a new value without being named by the caller.
 */
type Checked = { name: NameSegment[]; value: unknown; model?: unknown; reruns: number; queued?: boolean; run?: FieldRun; result?: Awaited<FieldRun> }
/**
 * One submit, from its event to its answer. `checked` holds the newest run of each field and is missing until the submit starts its own.
 * `round` marks the newest check of every field. `writes` are the fields that somebody wrote since the submit noted them, true for this
 * turn of the event loop (`turn` counts down to its end); `watched` are the fields whose writes `scope` reports. `mixed`: a rule wrote a field, or read
 * one that had changed, so the answers do not belong together and the submit checks every field again when all have come.
 */
type Submit = {
  checked?: Map<FormFieldEntry, Checked>
  round?: symbol
  timer?: ReturnType<typeof setTimeout>
  writes: Map<FormFieldEntry, boolean>
  turn: number
  watched: Set<FormFieldEntry>
  scope: EffectScope
  mixed?: boolean
}
// The submit that waits for an answer. A newer submit, a reset and an unmount end it; what its runs find later is then ignored.
let pending: Submit | undefined
const runsOf = (checked: Iterable<Checked>) => Promise.all([...checked].flatMap(({ run }) => run ?? []))

/**
 * One logical validation cycle: what one submit, or one `validate()` of the page, causes. It lasts until no submit and no check of the
 * form waits any more (`atRest`), so it also holds what a rule starts after an `await`: the check of that rule still waits then. A browser
 * cannot tell who calls after an `await`, so a call of the page in that time belongs to the cycle too, and the limits are far above
 * what a page does. `counts` has, for each field, how often it was named; `seen` the values at `check`, the last time that was looked at.
 */
type Cycle = { counts: Map<FormFieldEntry, number>; validations: number; submits: number; check: number; seen?: Map<FormFieldEntry, unknown>; stopped?: boolean }
let cycle: Cycle | undefined
/** The checks that have not answered, also those that newer ones replaced: a rule in one of them can still call `validate()`. */
const waiting = new Map<Checked, FormFieldEntry>()
/** How many calls of `validate()`, and submits, are inside each other now because rules made them at once. */
let depth = 0
/** The `validate()` calls that have not answered their caller. `end` rejects one as out of date. */
const calls = new Set<{ fields: FormFieldEntry[]; end: () => void }>()
const atRest = () => !waiting.size && !pending

const failedFields = (results: RunResults) => results.filter((r) => r.errors.length).map(({ name, errors, warnings }) => ({ name, errors, warnings }))

/** What the model holds for a field now. A submit hands over what was checked, so its rules get a copy that nobody else changes; `validate()` alone checks the model. */
function note(field: FormFieldEntry, submit?: Submit, reruns = 0): Checked {
  const name = field.name()
  const value = getValue(props.model, name)
  return { name, value: submit ? cloneValue(value) : value, model: submit && cloneValue(value), reruns }
}

/** Starts the rules of one field. A submit takes the run as its newest of that field, with the value that its round noted. */
function startRun(field: FormFieldEntry, submit?: Submit, noted?: Checked): Checked {
  const started = noted ?? note(field, submit)
  started.queued = false
  if (!noted) submit?.writes.delete(field)
  // Before the rules start: one of them can reset the form or validate a field itself, and `recheckAll` must then know this value.
  submit?.checked?.set(field, started)
  if (field.hasRules()) {
    waiting.set(started, field)
    const answered = (result?: Awaited<FieldRun>) => {
      started.result = result
      if (submit) noticeWrites(submit, field, true)
      waiting.delete(started)
      if (atRest()) cycle = undefined
    }
    // With `validateFirst` a rule can start long after its round, and then reads fields that have changed since beside a value that has not.
    const onRule = submit && (() => started.run && submit.checked?.get(field) === started && noticeWrites(submit, field, false))
    started.run = field.validate(undefined, started.value, onRule)
    started.run.then(answered, () => answered())
  }
  return started
}

/** The same content, for what `cloneValue` copies; anything else is the same when it is the same object. */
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

// Steps of promises: more than lie between the write of a rule and its answer. All of them run before the browser does anything else, so the
// end of the turn does not depend on time, as it would with a timer.
const TURN = 1000
async function endTurn(submit: Submit) {
  do await null
  while (--submit.turn > 0)
  for (const field of submit.writes.keys()) submit.writes.set(field, false)
}

/**
 * Reports each write to these fields until the submit ends. A browser cannot tell who writes after an `await`, but a rule that writes a field
 * nearly always answers in the same turn of the event loop, and a person or a page writes in a turn of its own.
 */
function watchWrites(submit: Submit, list: FormFieldEntry[]) {
  submit.scope.run(() => {
    for (const field of list) {
      if (submit.watched.has(field)) continue
      submit.watched.add(field)
      const wrote = () => {
        submit.writes.set(field, true)
        if (!submit.turn) void endTurn(submit)
        submit.turn = TURN
      }
      // The copy reads all that `note` copies and nothing else, so an instance of a class is not walked through.
      watch(() => cloneValue(getValue(props.model, field.name())), wrote, { flush: 'sync' })
    }
  })
}
/** Marks the submit as mixed when a field other than `own` no longer has the value that was noted: written in this turn, or at any time since. */
function noticeWrites(submit: Submit, own: FormFieldEntry, inThisTurn: boolean) {
  if (submit.mixed || pending !== submit) return
  for (const [field, now] of submit.writes) {
    const checked = field !== own && (now || !inThisTurn) && submit.checked?.get(field)
    if (checked && moved(checked)) return void (submit.mixed = true)
  }
}

/**
 * One check of all these fields for the submit; it replaces everything the submit held. A rule that starts at once can end the submit
 * or cause a newer round, and this one then starts nothing more. Only rules run in here, so a value that differs at the end was written
 * by one of them, maybe after the rule of that field had judged it: then every field is checked again.
 */
function startRound(submit: Submit, list: FormFieldEntry[], rerunsOf: (field: FormFieldEntry) => number = () => 0) {
  const round = (submit.round = Symbol())
  watchWrites(submit, list)
  submit.writes.clear()
  submit.mixed = false
  submit.checked = new Map(list.map((field) => [field, { ...note(field, submit, rerunsOf(field)), queued: true }]))
  const noted = [...submit.checked]
  for (const [field, checked] of noted) {
    startRun(field, submit, checked)
    if (pending !== submit || submit.round !== round) return
  }
  recheckAll(submit, [])
}

// More than a person or a page causes in one cycle. MAX_REPEATS: validations of a field while no value of the form changes, rounds in a
// row that one field causes unnamed, and calls that rules make inside each other at once, which also fill the stack. MAX_VALIDATIONS: all
// calls of `validate()` since the last submit, which a page that validates on every key causes too, and all submits that rules can have caused.
const MAX_REPEATS = 100
const MAX_VALIDATIONS = 1000

const newCycle = (submits = 0): Cycle => ({ counts: new Map(), validations: 0, submits, check: MAX_REPEATS / 2 })

/** Takes a `validate()` of these fields into the cycle that runs, or starts one. False when it must not run: it would go on for ever. */
function joinCycle(chosen: FormFieldEntry[]): boolean {
  if (!cycle || atRest()) cycle = newCycle()
  if (cycle.stopped) return false
  const { counts } = cycle
  let most = 0
  for (const field of chosen) {
    const count = (counts.get(field) ?? 0) + 1
    counts.set(field, count)
    most = Math.max(most, count)
  }
  let endless = ++cycle.validations > MAX_VALIDATIONS || depth >= MAX_REPEATS
  if (!endless && most >= cycle.check) {
    // The values are looked at only here, twice in 100 repeats. When one has changed, somebody works in the form.
    const seen = new Map(pick().map((field) => [field, cloneValue(getValue(props.model, field.name()))]))
    endless = !!cycle.seen && [...seen].every(([field, value]) => sameValue(value, cycle!.seen!.get(field)))
    Object.assign(cycle, { seen, check: most + MAX_REPEATS / 2 })
  }
  if (endless) stopCycle(cycle)
  return !endless
}

/**
 * Ends a cycle that would go on for ever. The validation that reached the limit starts no rule; it and every call that still waits
 * are answered as out of date, the submit gives up, and no field stays busy. Until the checks that wait have answered, or the next submit
 * or reset, more calls are refused in the same way, because they can come from the same rules.
 */
function stopCycle(ended: Cycle) {
  try {
    if (process.env.NODE_ENV === 'development') {
      const most = Math.max(0, ...ended.counts.values())
      const repeated = pick().filter((field) => (ended.counts.get(field) ?? 0) >= Math.max(1, most / 2))
      const names = new Set((repeated.length ? repeated : [...waiting.values()]).map((field) => `"${nameKey(field.name())}"`))
      console.warn(`[ispa-element] IForm: a validation that never ends was stopped. Rules keep calling validate() or submitting the form, again and again for: ${[...names].join(', ')}. Let a rule validate another field only when that field does not validate it back.`)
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
 * `validate()` of some fields while a submit waits, or a rule that wrote a field: when any value of the submit changed since the submit
 * noted it, the submit checks all its fields again, or it would hand over values that no rule saw together. True when it did.
 *
 * This ends. A round notes every value before its rules start, so a rule that calls `validate()` finds nothing changed and starts
 * nothing more. Only a rule that writes a new value each time could go on; the limits then end its cycle.
 */
function recheckAll(submit: Submit, named: FormFieldEntry[]): boolean {
  const old = submit.checked!
  const changed = [...old].flatMap(([field, checked]) => (moved(checked) ? field : []))
  if (!changed.length) return false
  const rerunsOf = (field: FormFieldEntry) => (named.includes(field) ? 0 : (old.get(field)?.reruns ?? 0) + (changed.includes(field) ? 1 : 0))
  if (changed.some((field) => rerunsOf(field) > MAX_REPEATS)) {
    stopCycle((cycle ??= newCycle()))
    return false
  }
  // A field that is gone cannot be checked again; `finish` does not hand over its old value.
  startRound(submit, pick().filter((field) => old.has(field) || named.includes(field)), rerunsOf)
  return true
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
    const call = { fields: chosen, end: () => (calls.delete(call), refuse([], true)) }
    calls.add(call)
    if (!joinCycle(chosen)) return call.end()
    const run = startFields(chosen, names !== undefined)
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

/** Starts the checks of one `validate()`, for the submit that waits too. Nothing when a rule that ran at once made the cycle end. */
function startFields(chosen: FormFieldEntry[], named: boolean): Promise<RunResults> | undefined {
  const submit = pending?.checked && pending
  const own = cycle!
  let round = false
  depth++
  try {
    if (submit && named) round = recheckAll(submit, chosen)
    // A check of every field replaces all of the submit, also what it holds of a field that is gone.
    else if (submit) {
      startRound(submit, chosen)
      round = true
    }
    const started: Checked[] = []
    for (const field of chosen) {
      if (own.stopped) return
      // The caller hears of the fields it named from the runs of the round. A round that ended early may not have come to them.
      const checked = round ? submit!.checked!.get(field) : undefined
      started.push(checked && !checked.queued ? checked : startRun(field, pending === submit ? submit : undefined))
    }
    if (own.stopped) return
    if (submit && pending === submit) void followRuns(submit)
    return runsOf(started)
  } finally {
    depth--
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

/** Forgets the cycle, and answers the `validate()` calls that wait for one of these fields: their rules checked values that are gone. */
function release(list: FormFieldEntry[]) {
  cycle = undefined
  waiting.clear()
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
  pending?.scope.stop()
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
 * `validate()` replaces those of its fields, and nobody waits for the replaced ones. It hands over the values that were checked, not
 * what the person or the page wrote since.
 */
function followRuns(submit: Submit): Promise<RunResults> {
  const checked = (submit.checked = new Map(submit.checked))
  const current = () => pending === submit && submit.checked === checked
  const runs = runsOf(checked.values())
  runs.then(
    (results) => {
      if (!current()) return
      if (submit.mixed && recheckAll(submit, [])) return void followRuns(submit)
      // The new round had no end.
      if (!current()) return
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

/** The values as they were checked, in a new object: a name inside another one (`address` and `address.city`) must not write into what a rule got. */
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

/** Ends the submit that waits with a `finishFailed`: it names what was refused so far, and the checks that have not answered are ended. */
function giveUp(cause: SubmitEndCause, why: Partial<ValidateErrorInfo>) {
  const checked = pending?.checked
  if (!checked) return
  cancelSubmit(cause)
  const errorFields = failedFields([...checked.values()].flatMap(({ result }) => result ?? []))
  refuseSubmit({ values: checkedValues(checked), errorFields, outOfDate: false, ...why })
}
// A longer delay overflows the timer of the browser, which then fires at once.
const MAX_DELAY = 2 ** 31 - 1

function onSubmit(event: Event) {
  event.preventDefault()
  event.stopPropagation()
  cancelSubmit('superseded')
  const submit: Submit = (pending = { writes: new Map(), turn: 0, watched: new Set(), scope: effectScope(true) })
  emit('submit', event)
  // The handler reset the form, or submitted it again.
  if (pending !== submit) return
  if (!props.model) return cancelSubmit('cancelled')
  // A rule can submit the form too, so a submit that starts while checks wait is counted in the cycle.
  cycle = newCycle(waiting.size ? (cycle?.submits ?? 0) + 1 : 0)
  if (cycle.submits > MAX_VALIDATIONS || depth >= MAX_REPEATS) {
    submit.checked = new Map(pick().map((field) => [field, note(field, submit)]))
    return stopCycle(cycle)
  }
  depth++
  try {
    startRound(submit, pick())
  } finally {
    depth--
  }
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
