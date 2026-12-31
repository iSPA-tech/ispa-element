<!--
  What it does: One field of an i-form - the label, the control, its validation message and an extra line.
  How to use it: props name, label, rules, required, help, extra, validateStatus, labelCol, wrapperCol, colon, labelSpacing, htmlFor, noStyle, validateFirst, validateTrigger; slots default, label, help, extra; events none.
  Footprint: fluid, height 62px vertical (22px label, 8px gap, 32px control), 32px horizontal; 24px bottom margin, which the message takes when there is one.
  Needs: form.
  Docs: https://element.ispa.tech/components/form-item
-->
<script setup lang="ts">
import { RULE_MESSAGES, afterPress, cloneValue, focusTarget, getValue, rulesForTrigger, setValue, toNamePath, validateValue, type FormRule, type NamePath, type RuleResult } from '@ispa-tech/element-core'
import { computed, Fragment, inject, nextTick, onBeforeUnmount, onMounted, provide, ref, shallowReactive, shallowRef, useId, useSlots, watch, watchEffect, type PropType, type VNode } from 'vue'
import { applyImportant } from '../composables/modal-dialog'
import { useIspaConfig } from '../config'
import { FORM, FORM_ITEM, claimFieldId, heldTexts, loneItems, releaseFieldId, type FormCol, type FormFieldEntry, type HeldText, type LabelSpacing, type RuleCalls } from '../form-context'
import { forSubmit } from '../form-rule-calls'
import type { FormFieldContext } from '../form-field'

defineOptions({ name: 'IFormItem', inheritAttrs: false })

const props = defineProps({
  /** Path of the value in the form's model: `'title'` or `['address', 'city']`. Without it nothing is validated. */
  name: { type: [String, Number, Array] as PropType<NamePath>, default: undefined },
  label: { type: String, default: undefined },
  /** Rules of this item. They replace the form's rules for the same name. */
  rules: { type: [Object, Array] as PropType<FormRule | FormRule[]>, default: undefined },
  /** Shows the star; with a name and no required rule, adds one. */
  required: { type: Boolean, default: undefined },
  /** A message shown instead of the validation errors. */
  help: { type: String, default: undefined },
  /** A grey line under the control. */
  extra: { type: String, default: undefined },
  /** `error`, `warning`, `success` or `validating`, set by the page instead of the rules. */
  validateStatus: { type: String, default: undefined },
  labelCol: { type: Object as PropType<FormCol>, default: undefined },
  wrapperCol: { type: Object as PropType<FormCol>, default: undefined },
  colon: { type: Boolean, default: undefined },
  /** Space under the label in the vertical layout; the form's by default. */
  labelSpacing: { type: String as PropType<LabelSpacing>, default: undefined },
  /** The id the label points at. Defaults to the id the item gives its control. */
  htmlFor: { type: String, default: undefined },
  /** Only the control: no label, no message, no margin. The rules still run. */
  noStyle: { type: Boolean, default: false },
  /** Stop at the first failing rule. */
  validateFirst: { type: Boolean, default: false },
  validateTrigger: { type: [String, Array] as PropType<string | string[]>, default: undefined },
})

// The 24px item gap at zero specificity, in a layered style: a margin
// class on the item wins, and a parent's space-y-* replaces it (pages tighten a
// column of fields that way) except on the last child. In an i-box
// the items keep the gap (the box's own spacing lost to the item margin) but the last
// one has none, as the box's last-child rule beat the item margin.
const BOTTOM_GAP = '[:where(:not([class*=space-y-])>&:not(:last-child))]:mb-6 [:where(:not(.i-box)>&:last-child)]:mb-6'
const HELP_GAP = '[:where(&)]:mb-0'

const slots = useSlots()
const config = useIspaConfig()
const form = inject(FORM, null)

const namePath = computed(() => toNamePath(props.name))
const uid = useId()
const plainId = computed(() => {
  if (!namePath.value.length) return undefined
  const joined = namePath.value.join('_')
  // The 0.x ids, which pages and tests select by: `<form name>_<path>` or `form_item_<path>`.
  return form?.name.value ? `${form.name.value}_${joined}` : `form_item_${joined}`
})
// Two forms on a page can have a field of the same name (a list filter and an edit dialog). The first item keeps the
// plain id; a later one adds its own suffix, so a label never points into the other form.
const claim = Symbol()
const shared = ref(false)
function claimId(id: string | undefined, before?: string) {
  if (before) releaseFieldId(before, claim)
  shared.value = !!id && !claimFieldId(id, claim)
}
onMounted(() => watch(plainId, claimId, { immediate: true }))
onBeforeUnmount(() => plainId.value && releaseFieldId(plainId.value, claim))
const fieldId = computed(() => (shared.value && plainId.value ? `${plainId.value}_${uid}` : plainId.value))
const pathText = computed(() => namePath.value.join('-'))
// Outside a form nothing else ties the label to its control, so the item sees to it: see `LoneItem`.
const firstControl = shallowRef<symbol>()
const controls = shallowReactive(new Map<symbol, () => string | undefined>())
const started = ref(false)
const loneFor = ref<string>()
const linksAlone = computed(() => !form && hasLabel.value && props.htmlFor === undefined)
const controlId = computed(() => fieldId.value ?? (linksAlone.value ? `${uid}-control` : undefined))
const grouped = computed(() => started.value && linksAlone.value && controls.size > 1)

/** Before the controls are there (on a server, and in the first render), what the slot shows says which control the label names. */
const TAKES_ID = new Set(['IInput', 'ITextarea', 'IInputNumber', 'ISelect', 'ICascader', 'IAutoComplete', 'IDatePicker', 'ITimePicker'])
function firstFor(): string | undefined {
  const found: VNode[] = []
  let unknown = false
  const look = (nodes: unknown) => {
    for (const node of Array.isArray(nodes) ? (nodes as VNode[]) : []) {
      const type = node?.type as { name?: string } | string | symbol | undefined
      if (type === Fragment || (typeof type === 'string' && !['input', 'select', 'textarea'].includes(type))) look(node.children)
      else if (typeof type === 'string') unknown = true
      else if (type && typeof type !== 'symbol') TAKES_ID.has(type.name ?? '') ? found.push(node) : (unknown = true)
    }
  }
  look(slots.default?.())
  if (found.length > 1) return fieldId.value
  // A component of the page may hold any number of controls: the label then waits until they are there.
  return found.length && !unknown ? ((found[0]!.props?.id as string | undefined) ?? controlId.value) : fieldId.value
}
const labelFor = computed(() => (!linksAlone.value ? (props.htmlFor ?? fieldId.value) : started.value ? loneFor.value : firstFor()))
// After the page is drawn: the id of the page may sit on the root of a control, where a label cannot name it.
onMounted(() => {
  watch(
    () => [controls.size, controls.values().next().value?.(), controlId.value, fieldId.value] as const,
    ([count, own, id, plain]) => {
      const labelable = own !== undefined && document.getElementById(own)?.matches('input, select, textarea, button')
      // The `name` of an item has always tied its label to the first control, so it stays that way with several of them.
      loneFor.value = count !== 1 ? plain : labelable ? own : id
    },
    { immediate: true, flush: 'post' },
  )
  started.value = true
})
const value = computed(() => getValue(form?.model.value, namePath.value))
// The value the item started with: resetFields() puts it back.
const initial = cloneValue(value.value)

// Without a `validateTrigger`, rules wait for the blur, so nobody reads an error at the first letter; once the
// item has shown a message it also checks on change, so the message goes as soon as the value is right.
const failed = ref(false)
const trigger = computed<string | string[]>(() => props.validateTrigger ?? form?.validateTrigger.value ?? (failed.value ? ['blur', 'change'] : 'blur'))
const mergedRules = computed<FormRule[]>(() => {
  const own = props.rules
  const formRules = form?.rules.value
  const fromForm = formRules && namePath.value.length ? (formRules[namePath.value.join('.')] ?? getValue(formRules, namePath.value)) : undefined
  const list = ([] as FormRule[]).concat((own ?? fromForm ?? []) as FormRule | FormRule[])
  if (list.some((rule) => rule.required) || props.required === undefined) return list
  return [...list, { required: props.required }]
})
const isRequired = computed(() => props.required ?? mergedRules.value.some((rule) => rule.required))

const errors = ref<string[]>([])
const warnings = ref<string[]>([])
const state = ref<string | undefined>(undefined)
/** A rule had refused the value when the check began that runs. */
const refused = ref(false)
let run = 0
// The run of every rule (a submit or `validate()`) that has not answered yet.
let fullRun = -1
// A reset writes the model; the change that write reports is not validated (the 0.x `validateDisabled`).
let resetting = false

const labelText = computed(() => (typeof props.label === 'string' ? props.label : props.name !== undefined ? String(props.name) : ''))

// Text that a control could not accept. The control shows the reason itself, so the item only answers for it; its rules would judge the value before.
const held = shallowReactive(new Map<symbol, HeldText>())
const refusedText = () => [...held.values()].find((text) => text.message())
const heldText = () => refusedText()?.message() ?? ''

/** The built-in rule messages in the page's language: `ispa.form.email`, `ispa.form.string-min` and so on. */
const ruleTexts = () => Object.fromEntries(Object.entries(RULE_MESSAGES).map(([key, text]) => [key, config.t(`ispa.form.${key}`, text)]))

/** `checked` is the value to check: for a submit the form gives the value that its round noted, so all its rules judge one and the same. */
async function validate(triggerName?: string, checked: unknown = value.value, submit?: RuleCalls): Promise<RuleResult & { name: typeof namePath.value }> {
  const name = namePath.value
  if (name.length && heldText()) {
    cancel()
    fullRun = -1
    errors.value = []
    warnings.value = []
    state.value = undefined
    return { name, errors: [heldText()], warnings: [] }
  }
  let rules = rulesForTrigger(mergedRules.value, triggerName, trigger.value)
  if (!name.length || !rules.length) return { name, errors: [], warnings: [] }
  // A blur or a change that replaces a run of every rule runs them all, or the item would lose what the other rules find.
  const full = !triggerName || fullRun === run
  if (full) rules = mergedRules.value
  if (submit) rules = rules.map((rule) => forSubmit(rule, submit))
  if (triggerName) holdStill()
  else moveOn()
  const token = ++run
  fullRun = full ? token : -1
  // What a server said does not show for the time of the check at a field that a rule had refused.
  refused.value = errors.value.length > 0 || (state.value === 'validating' && refused.value)
  state.value = 'validating'
  errors.value = []
  const messages = { required: config.t('ispa.form.required', 'Please enter ${label}'), default: config.t('ispa.form.invalid', '${label} is not valid'), ...ruleTexts() }
  const result = await validateValue(checked, rules, { label: labelText.value, name, validateFirst: props.validateFirst, messages })
  if (token === run) {
    holdStill()
    fullRun = -1
    errors.value = result.errors
    warnings.value = result.warnings
    state.value = result.errors.length ? 'error' : 'success'
    if (result.errors.length || result.warnings.length) failed.value = true
  }
  return { name, ...result }
}

/** Ends a check that has not answered: its result is not shown, and the item is not shown as being checked. */
function cancel() {
  run++
  if (state.value === 'validating') state.value = undefined
}
onBeforeUnmount(cancel)

function clear() {
  moveOn()
  run++
  held.forEach((text) => text.hush())
  errors.value = []
  warnings.value = []
  state.value = undefined
  failed.value = false
  resetting = false
}

function reset() {
  clear()
  if (!form?.model.value || !namePath.value.length) return
  resetting = true
  setValue(form.model.value, namePath.value, cloneValue(initial))
  nextTick(() => (resetting = false))
  held.forEach((text) => text.cancel())
}

// The error of a rule comes first: a server often repeats what the rules say. What it said of the value is not about text that was refused since.
const shownErrors = computed(() => (errors.value.length ? errors.value : heldText() || (state.value === 'validating' && refused.value) ? [] : form?.serverErrors?.(entry) ?? []))
const itemErrors = () => (heldText() ? [heldText()] : shownErrors.value)

// What the item draws. A message that comes or goes moves what stands under the field, and leaving the field is part of the press on a button there:
// the button would be gone from under the pointer before the release, and get no click. So the picture stays as it was until the press is over. Only
// the picture: the rules run at once, and `errors()` and a submit have their answer.
type Picture = { status: string; help: string[]; errors: string[] }
const live = computed<Picture>(() => ({
  status: props.validateStatus ?? (shownErrors.value.length ? 'error' : warnings.value.length ? 'warning' : state.value) ?? '',
  help: props.help !== undefined ? [props.help] : shownErrors.value.length ? shownErrors.value : warnings.value,
  errors: itemErrors(),
}))
const still = shallowRef<Picture>()
const picture = computed(() => still.value ?? live.value)
// The last one on the page: a control may report a change and the blur in one go, and the first of the two has already cleared the errors.
let drawn: Picture | undefined
let stopHolding = () => {}
function moveOn() {
  stopHolding()
  still.value = undefined
}
function holdStill() {
  if (still.value) return
  still.value = drawn
  stopHolding = afterPress(moveOn)
}
onBeforeUnmount(() => stopHolding())
const status = computed(() => picture.value.status)
const statusRef = computed(() => status.value)

const labelId = computed(() => (hasLabel.value && !props.noStyle ? `${uid}-label` : undefined))
const messageId = computed(() => (withHelp.value && !props.noStyle ? `${uid}-message` : undefined))

const extraId = computed(() => (hasExtra.value && !props.noStyle ? `${uid}-extra` : undefined))

const context: FormFieldContext = {
  onFieldChange: () => {
    form?.fieldChanged?.()
    if (resetting) return void (resetting = false)
    void validate('change')
  },
  onFieldBlur: () => void validate('blur'),
  id: fieldId,
  status: statusRef,
  labelId,
  messageId,
  extraId,
  required: isRequired,
}
provide(FORM_ITEM, context)
heldTexts.set(context, {
  asked: () => !!form?.model.value && namePath.value.length > 0,
  add: (control, text) => void held.set(control, text),
  remove: (control) => void held.delete(control),
})
if (!form)
  loneItems.set(context, {
    idFor: (control) => ((firstControl.value ??= control) === control ? controlId.value : undefined),
    add: (control, ownId) => void controls.set(control, ownId),
    remove: (control) => {
      controls.delete(control)
      if (firstControl.value === control) firstControl.value = controls.keys().next().value
    },
  })

const root = ref<HTMLElement>()
const key = Symbol('form-item')
const entry: FormFieldEntry = {
  name: () => namePath.value,
  id: () => fieldId.value,
  hasRules: () => mergedRules.value.length > 0 || heldText() !== '',
  heldText,
  settle: (leaveFocused) => held.forEach((text) => text.settle(leaveFocused)),
  unfinished: () => [...held.values()].some((text) => text.unfinished?.()),
  focusHeld: () => refusedText()?.focus() === true,
  typing: () => [...held.values()].some((text) => text.typing()),
  required: () => isRequired.value,
  validate,
  reset,
  clear,
  cancel,
  path: () => pathText.value,
  errors: itemErrors,
  shown: () => picture.value.errors,
  label: () => labelText.value,
  el: () => root.value ?? (fieldId.value ? document.getElementById(fieldId.value) ?? undefined : undefined),
}
watch(picture, (now) => (drawn = now), { flush: 'post', immediate: true })
watch(() => namePath.value.length > 0, (named) => (named ? form?.register(key, entry) : form?.unregister(key)), { immediate: true })
onBeforeUnmount(() => form?.unregister(key))

const layout = computed(() => form?.layout.value ?? 'horizontal')
// A horizontal item stacks below 640px: a label column of a few 24ths has no room there.
const narrow = ref(false)
const query = typeof window !== 'undefined' ? window.matchMedia?.('(max-width: 639.9px)') : undefined
const onQuery = () => (narrow.value = query?.matches === true)
onQuery()
query?.addEventListener?.('change', onQuery)
onBeforeUnmount(() => query?.removeEventListener?.('change', onQuery))
const vertical = computed(() => layout.value === 'vertical' || (layout.value === 'horizontal' && narrow.value))
const labelCol = computed(() => props.labelCol ?? form?.labelCol.value)
const wrapperCol = computed(() => props.wrapperCol ?? form?.wrapperCol.value)
// Literal classes for the Tailwind scanner.
const LABEL_SPACING: Record<LabelSpacing, string> = { default: 'pb-2', tight: 'pb-1', none: 'pb-0' }
const labelPad = computed(() => LABEL_SPACING[props.labelSpacing ?? form?.labelSpacing.value ?? 'default'] ?? 'pb-2')
const showColon = computed(() => !vertical.value && (props.colon ?? form?.colon.value ?? true))
const hasLabel = computed(() => !!props.label || !!slots.label)
const helpText = computed(() => picture.value.help)
const withHelp = computed(() => !!slots.help || helpText.value.length > 0)
const helpTone = computed(() =>
  status.value === 'error' ? 'text-danger-ink' : status.value === 'warning' ? 'text-warning dark:text-warning-ink' : status.value === 'success' ? 'text-success dark:text-success-ink' : 'text-ink-faint',
)
const hasExtra = computed(() => props.extra !== undefined || !!slots.extra)

// One polite region that stays in the page: it speaks when the error text changes, not each time the rules run.
const announced = ref('')
watch([status, helpText], () => {
  if (status.value !== 'validating') announced.value = status.value === 'error' ? helpText.value.join(' ') : ''
}, { immediate: true })

// A column of 24: `span` is the width, `offset` the space before it. Inline styles carry `important` (the admin
// builds Tailwind in important mode).
const colStyle = (col: FormCol | undefined, rest: boolean): Record<string, string> => {
  const style: Record<string, string> = {}
  const span = col?.span === undefined ? undefined : Number(col.span)
  if (span !== undefined && !Number.isNaN(span)) Object.assign(style, { flex: `0 0 ${(span / 24) * 100}%`, maxWidth: `${(span / 24) * 100}%` })
  // The control column without a span: flex 1 1 auto, so its row wraps when the control does not fit.
  else if (rest) Object.assign(style, { flex: '1 1 auto', minWidth: '0' })
  if (col?.offset !== undefined) style.marginInlineStart = `${(Number(col.offset) / 24) * 100}%`
  if (col?.style && typeof col.style === 'object') Object.assign(style, col.style)
  return style
}
const labelColEl = ref<HTMLElement>()
const controlEl = ref<HTMLElement>()
let labelNames: string[] = []
let controlNames: string[] = []
onMounted(() => {
  watchEffect(() => {
    if (labelColEl.value) labelNames = applyImportant(labelColEl.value, vertical.value ? {} : colStyle(labelCol.value, false), labelNames)
    if (controlEl.value) controlNames = applyImportant(controlEl.value, vertical.value ? {} : colStyle(wrapperCol.value, true), controlNames)
  })
})

function focusControl(event: MouseEvent) {
  // The label's `for` already focuses a native control; a control whose input has another id gets the focus here.
  const id = labelFor.value
  if (!id || document.getElementById(id)) return
  event.preventDefault()
  focusTarget(controlEl.value)?.focus()
}
</script>

<template>
  <slot v-if="noStyle" />
  <div
    v-else
    ref="root"
    v-bind="$attrs"
    class="i-form-item align-top"
    :class="[layout === 'inline' ? 'me-4 mb-0 flex-none flex-wrap' : withHelp ? HELP_GAP : BOTTOM_GAP]"
    :data-status="status || undefined"
  >
    <div class="flex" :class="vertical ? 'flex-col' : 'flex-row flex-wrap'" data-part="row">
      <div
        v-if="hasLabel"
        ref="labelColEl"
        data-part="label-col"
        :class="[
          vertical ? `${labelPad} text-start leading-[22px] whitespace-normal` : 'grow-0 align-middle break-words whitespace-normal',
          !vertical && (labelCol?.class ?? ''),
          !vertical && (props.labelCol ? '' : form?.labelAlign.value === 'left' ? 'text-start' : 'text-end'),
        ]"
      >
        <label
          :id="labelId"
          :for="labelFor"
          data-part="label"
          class="relative max-w-full items-center text-sm text-ink/88"
          :class="vertical ? 'flex min-h-[22px]' : 'inline-flex min-h-8'"
          @click="focusControl"
        >
          <span v-if="isRequired" aria-hidden="true" class="me-1 inline-block font-[SimSun,sans-serif] text-sm leading-none text-danger dark:text-danger-ink" data-part="required">*</span>
          <slot name="label">{{ label }}</slot>
          <span v-if="!vertical" aria-hidden="true" class="relative -top-px ms-0.5 me-2" :class="showColon ? '' : 'invisible'">:</span>
        </label>
      </div>
      <div ref="controlEl" data-part="control" :role="grouped ? 'group' : undefined" :aria-labelledby="grouped ? labelId : undefined" class="flex min-w-0 flex-[1_1_auto] flex-col" :class="!vertical && (wrapperCol?.class ?? '')">
        <div class="relative flex min-h-8 items-center" data-part="control-input">
          <div class="max-w-full flex-auto"><slot /></div>
        </div>
        <div v-if="withHelp" :id="messageId" class="min-h-6 pt-1.5 text-xs/4" :class="helpTone" data-part="help">
          <slot name="help">
            <div v-for="(message, i) in helpText" :key="i">{{ message }}</div>
          </slot>
        </div>
        <div v-if="hasExtra" :id="extraId" class="min-h-6 pt-1.5 text-xs/4 text-ink-faint" data-part="extra"><slot name="extra">{{ extra }}</slot></div>
        <div class="sr-only" aria-live="polite" data-part="live">{{ announced }}</div>
      </div>
    </div>
  </div>
</template>
