<!--
  What it does: A form that validates its i-form-item fields against rules, with horizontal, vertical and inline layouts and validation methods.
  How to use it: props model, rules, layout, labelCol, wrapperCol, labelAlign, colon, labelSpacing, disabled, validateTrigger, name; slots default; events submit, finish, finishFailed.
  Footprint: fluid, height the items; inline puts them in a wrapping row.
  Needs: form-item.
  Docs: https://element.ispa.io/components/form
-->
<script setup lang="ts">
import { cloneValue, getValue, nameKey, setValue, toNamePath, type FormRule, type NamePath, type NameSegment } from '@ispa-tech/element-core'
import { computed, normalizeClass, provide, useAttrs, type PropType } from 'vue'
import { FORM, type FormCol, type FormFieldEntry, type FormLayout, type LabelSpacing, type ValidateErrorInfo } from '../form-context'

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
  /** Space under the labels of the vertical layout: `default` 8px (ant-design), `tight` 4px, `none`. */
  labelSpacing: { type: String as PropType<LabelSpacing>, default: 'default' },
  /** Disables every native control inside. */
  disabled: { type: Boolean, default: false },
  /** When a rule without its own `trigger` runs: `change` (default) or `blur`. */
  validateTrigger: { type: [String, Array] as PropType<string | string[]>, default: undefined },
  /** Prefix of the ids the items give their controls. */
  name: { type: String, default: undefined },
})

const emit = defineEmits<{
  submit: [event: Event]
  finish: [values: Record<string, unknown>]
  finishFailed: [info: ValidateErrorInfo]
}>()

const fields = new Map<symbol, FormFieldEntry>()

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

let latest: Promise<unknown> | undefined

/**
 * Run the rules of these fields (all by default). Resolves with their values; rejects with
 * `{ values, errorFields, outOfDate }` as ant-design does. `outOfDate` is true when a newer validation started.
 */
function validateFields(names?: NamePath[]): Promise<Record<string, unknown>> {
  if (!props.model) return Promise.reject(new Error('i-form: `model` is required to validate'))
  const run = Promise.all(pick(names).filter((field) => field.hasRules()).map((field) => field.validate()))
  latest = run
  const result = run.then((results) => {
    const values = getFieldsValue(names)
    const errorFields = results.filter((r) => r.errors.length).map(({ name, errors, warnings }) => ({ name, errors, warnings }))
    if (!errorFields.length && latest === run) return values
    return Promise.reject({ values, errorFields, outOfDate: latest !== run } satisfies ValidateErrorInfo)
  })
  // A rejection nobody awaits is not an error in the console.
  result.catch(() => {})
  return result
}

const resetFields = (names?: NamePath[]) => pick(names).forEach((field) => field.reset())
const clearValidate = (names?: NamePath[]) => pick(names).forEach((field) => field.clear())

const fieldElement = (name?: NamePath) => {
  const field = pick(name === undefined ? undefined : [name])[0]
  const id = field?.id()
  return (id && document.getElementById(id)) || field?.el()
}

function scrollToField(name: NamePath, options: ScrollIntoViewOptions = {}) {
  fieldElement(name)?.scrollIntoView({ block: 'nearest', ...options })
}

/** Focus the control of a field: its element by id, or the first focusable thing in the item. */
function focusField(name: NamePath) {
  const el = fieldElement(name)
  const target = el?.matches('input, textarea, select, button, [tabindex]') ? el : el?.querySelector<HTMLElement>('input:not([type="hidden"]), textarea, select, [tabindex]:not([tabindex="-1"])')
  target?.focus()
}

function onSubmit(event: Event) {
  event.preventDefault()
  event.stopPropagation()
  emit('submit', event)
  if (!props.model) return
  validateFields().then(
    (values) => emit('finish', values),
    (info: ValidateErrorInfo) => {
      emit('finishFailed', info)
      // The operator lands on the first field to fix.
      if (info.errorFields?.length) focusField(info.errorFields[0]!.name)
    },
  )
}

// The fieldset (display: contents) sits between the form and its items, so a page class that styles the form's
// children (space-y-*, divide-*, *: variants, an i-box's last-child rule) goes on the fieldset as well, where the items
// are its children, as they were the ant-design form's.
const attrs = useAttrs()
const childClasses = computed(() =>
  normalizeClass(attrs.class)
    .split(/\s+/)
    .filter((c) => /(^|:)(space-[xy]-|divide-)|^\*{1,2}:/.test(c) || c === 'i-box')
    .join(' '),
)

// The root takes ant-design's form text (14px, line height 1.5714 as a ratio, 22px) at zero specificity, so a page class wins.
defineExpose({ validate: validateFields, validateFields, resetFields, clearValidate, scrollToField, getFieldsValue })
</script>

<template>
  <form class="i-form [:where(&)]:text-sm/[1.5714285714285714] [:where(&)]:text-ink" :class="layout === 'inline' ? 'flex flex-wrap' : ''" @submit="onSubmit">
    <!-- `display: contents` keeps the layout; a disabled fieldset disables every native control inside. -->
    <fieldset class="contents" :class="childClasses" :disabled="disabled"><slot /></fieldset>
  </form>
</template>
