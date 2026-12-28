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
 * `reruns` counts, in a row, the rounds that this field caused by a new value without being named by the caller.
 */
type Checked = { name: NameSegment[]; value: unknown; model?: unknown; reruns: number; queued?: boolean; run?: FieldRun; result?: Awaited<FieldRun> }
/**
 * One submit, from its event to its answer. `checked` holds the newest run of each field and is missing until the submit starts its own.
 * `round` marks the newest check of every field, `rechecks` counts those that `recheckAll` started, and `depth` is how many are
 * starting now, one inside the other.
 */
type Submit = { checked?: Map<FormFieldEntry, Checked>; round?: symbol; rechecks: number; depth: number; timer?: ReturnType<typeof setTimeout> }
// The submit that waits for an answer. A newer submit, a reset and an unmount end it; what its runs find later is then ignored.
let pending: Submit | undefined
const runsOf = (checked: Iterable<Checked>) => Promise.all([...checked].flatMap(({ run }) => run ?? []))

const failedFields = (results: RunResults) => results.filter((r) => r.errors.length).map(({ name, errors, warnings }) => ({ name, errors, warnings }))

/** What the model holds for a field now. A submit hands over what was checked, so its rules get a copy that nobody else changes; `validate()` alone checks the model. */
function note(field: FormFieldEntry, submit?: Submit, reruns = 0): Checked {
  const name = field.name()
  const value = getValue(props.model, name)
  return { name, value: submit ? cloneValue(value) : value, model: submit && cloneValue(value), reruns }
}

/** Starts the rules of one field. A submit takes the run as its newest of that field. */
function startRun(field: FormFieldEntry, submit?: Submit, reruns = 0): Checked {
  const started = note(field, submit, reruns)
  // Before the rules start: one of them can reset the form or validate a field itself, and `recheckAll` must then know this value.
  submit?.checked?.set(field, started)
  if (field.hasRules()) {
    started.run = field.validate(undefined, started.value)
    started.run.then((result) => (started.result = result), () => {})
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

/**
 * One check of all these fields for the submit; it replaces everything the submit held. A rule that starts at once can end the submit
 * or cause a newer round, and this one then starts nothing more.
 */
function startRound(submit: Submit, list: FormFieldEntry[], rerunsOf: (field: FormFieldEntry) => number = () => 0) {
  const round = (submit.round = Symbol())
  submit.checked = new Map(list.map((field) => [field, { ...note(field, submit, rerunsOf(field)), queued: true }]))
  submit.depth++
  for (const field of list) {
    startRun(field, submit, rerunsOf(field))
    if (pending !== submit || submit.round !== round) break
  }
  submit.depth--
}

// More than a person or a page causes while one submit waits. MAX_RERUNS: rounds in a row that one field causes unnamed, and rounds that
// rules start inside each other at once, which also fill the stack. MAX_RECHECKS: all rounds, which a page that validates on every key causes too.
const MAX_RERUNS = 100
const MAX_RECHECKS = 1000
/**
 * `validate()` of some fields while a submit waits: when any value of the submit changed since the submit noted it, the submit checks
 * all its fields again, or it would hand over values that no rule saw together. True when it did.
 *
 * This ends. A round notes every value before its rules start, so a rule that calls `validate()` finds nothing changed and starts
 * nothing more. Only a rule that writes a new value each time could go on; the limits then end its submit.
 */
function recheckAll(submit: Submit, named: FormFieldEntry[]): boolean {
  const old = submit.checked!
  const changed = [...old].flatMap(([field, { name, model }]) => (sameValue(model, getValue(props.model, name)) ? [] : field))
  if (!changed.length) return false
  const rerunsOf = (field: FormFieldEntry) => (named.includes(field) ? 0 : (old.get(field)?.reruns ?? 0) + (changed.includes(field) ? 1 : 0))
  if (++submit.rechecks > MAX_RECHECKS || submit.depth > MAX_RERUNS || changed.some((field) => rerunsOf(field) > MAX_RERUNS)) {
    giveUp('validation_limit', { outOfDate: true })
    return false
  }
  // A field that is gone cannot be checked again; `finish` does not hand over its old value.
  startRound(submit, pick().filter((field) => old.has(field) || named.includes(field)), rerunsOf)
  return true
}

/**
 * Run the rules of these fields (all by default). Resolves with their values; rejects with
 * `{ values, errorFields, outOfDate }`. `outOfDate` is true when a newer validation started.
 */
function validateFields(names?: NamePath[]): Promise<Record<string, unknown>> {
  if (!props.model) return Promise.reject(new Error('i-form: `model` is required to validate'))
  const submit = pending?.checked && pending
  const chosen = pick(names)
  let round = false
  if (submit && names !== undefined) round = recheckAll(submit, chosen)
  // A check of every field replaces all of the submit, also what it holds of a field that is gone.
  else if (submit) {
    startRound(submit, chosen)
    round = true
  }
  const run = runsOf(
    chosen.map((field) => {
      // The caller hears of the fields it named from the runs of the round. A round that ended early may not have come to them.
      const own = round ? submit!.checked!.get(field) : undefined
      return own && !own.queued ? own : startRun(field, pending === submit ? submit : undefined)
    }),
  )
  latest = run
  if (submit && pending === submit) void followRuns(submit)
  const result = run.then((results) => {
    const values = getFieldsValue(names)
    const errorFields = failedFields(results)
    if (!errorFields.length && latest === run) return values
    return Promise.reject({ values, errorFields, outOfDate: latest !== run } satisfies ValidateErrorInfo)
  })
  // A rejection nobody awaits is not an error in the console.
  result.catch(() => {})
  return result
}

function resetFields(names?: NamePath[]) {
  const list = pick(names)
  // The values that the submit checks are gone, so it ends without an event.
  if (names === undefined || list.length) cancelSubmit('cancelled')
  list.forEach((field) => field.reset())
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
}

/** Ends the submit that waits, without an event. A field whose check it still waited for is no longer shown as being checked. */
function cancelSubmit(cause: SubmitEndCause) {
  if (!pending) return
  const { checked } = pending
  endSubmit()
  checked?.forEach(({ result }, field) => !result && field.cancel?.())
  props.submitEnded?.({ cause })
}
onBeforeUnmount(() => cancelSubmit('cancelled'))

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
  const submit: Submit = (pending = { rechecks: 0, depth: 0 })
  emit('submit', event)
  // The handler reset the form, or submitted it again.
  if (pending !== submit) return
  if (!props.model) return cancelSubmit('cancelled')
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
