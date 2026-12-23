<!--
  What it does: A set of pills to pick one value or several, such as a category filter, made of native radios or checkboxes so a plain form works without script.
  How to use it: props modelValue, options, multiple, name, label, hideLabel, size, wrap, autoSubmit; slots none; events update:modelValue, change.
  Footprint: fluid, height one row of 44px chips (36px at sm, with a 44px hit area); more rows when wrap is on.
  Needs: none.
  Docs: https://element.ispa.io/components/chip-group
-->
<script setup lang="ts">
import { computed, useId, type PropType } from 'vue'
import { useFormField } from '../form-field'

defineOptions({ name: 'IChipGroup', inheritAttrs: false })

type ChipValue = string | number
type ChipOption = { value: ChipValue; label: string; count?: number; disabled?: boolean }

const props = defineProps({
  /** The chosen value, or the list of chosen values when `multiple`. */
  modelValue: { type: [String, Number, Array] as PropType<ChipValue | ChipValue[] | null>, default: null },
  options: { type: Array as PropType<ChipOption[]>, default: () => [] },
  /** Checkboxes and a list value instead of radios and one value. */
  multiple: { type: Boolean, default: false },
  /** The form field name; `name[]` in multiple mode. */
  name: { type: String, default: '' },
  /** The name of the group. Required. */
  label: { type: String, required: true },
  /** Keep the label for screen readers only. */
  hideLabel: { type: Boolean, default: false },
  /** `base` (44px) or `sm` (36px, hit area padded to 44px). */
  size: { type: String, default: 'base' },
  /** `false` keeps one row that scrolls sideways. */
  wrap: { type: Boolean, default: true },
  /** Submit the closest form on every change. */
  autoSubmit: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'change'])

const field = useFormField()

// Radios need a shared name to behave as one group, so one is made up when the page gives none.
const generated = useId()
const radioName = computed(() => props.name || `i-chip-${generated}`)
const inputName = computed(() => (props.multiple ? (props.name ? `${props.name}[]` : undefined) : radioName.value))
const chosen = computed<ChipValue[]>(() => (Array.isArray(props.modelValue) ? props.modelValue : props.modelValue === null ? [] : [props.modelValue]))
const isChecked = (value: ChipValue) => chosen.value.some((v) => String(v) === String(value))

function onChange(option: ChipOption, event: Event) {
  const input = event.target as HTMLInputElement
  if (option.disabled) return
  let next: ChipValue | ChipValue[]
  if (props.multiple) {
    // Option order, whatever order the chips were chosen in.
    next = props.options.filter((o) => (o === option ? input.checked : isChecked(o.value))).map((o) => o.value)
  } else {
    next = option.value
  }
  emit('update:modelValue', next)
  emit('change', next)
  field.onFieldChange()
  if (props.autoSubmit) input.closest('form')?.requestSubmit()
}

const CHIP =
  'inline-flex items-center gap-1.5 rounded-full bg-surface text-sm text-ink inset-ring inset-ring-border-strong transition-colors duration-fast ease-standard peer-checked:bg-primary peer-checked:text-on-primary peer-checked:inset-ring-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus peer-enabled:hover:inset-ring-primary peer-disabled:opacity-60 motion-reduce:transition-none'
</script>

<template>
  <fieldset class="i-chip-group m-0 min-w-0 border-0 p-0" :data-size="size" :data-wrap="wrap ? 'true' : 'false'" v-bind="$attrs" :aria-describedby="field.describedBy($attrs['aria-describedby'])" @focusout="field.onFocusout">
    <legend class="mb-2 p-0 text-sm font-medium text-ink" :class="hideLabel ? 'sr-only' : ''" data-part="legend">{{ label }}</legend>
    <div class="flex" :class="[size === 'sm' ? 'gap-x-2' : 'gap-2', wrap ? 'flex-wrap' : 'snap-x snap-proximity flex-nowrap overflow-x-auto py-1']" data-part="list">
      <label v-for="option in options" :key="String(option.value)" class="group/chip relative inline-flex shrink-0 snap-start cursor-pointer has-disabled:cursor-not-allowed" :class="size === 'sm' ? 'py-1' : ''" data-part="chip">
        <input
          class="peer sr-only"
          :type="multiple ? 'checkbox' : 'radio'"
          :name="inputName"
          :value="String(option.value)"
          :checked="isChecked(option.value)"
          :disabled="option.disabled === true"
          :aria-invalid="multiple ? field.invalid() : undefined"
          @change="onChange(option, $event)"
        />
        <span :class="[CHIP, size === 'sm' ? 'min-h-9 px-3' : 'min-h-11 px-4']" data-part="face">
          <svg class="hidden size-4 shrink-0 group-has-checked/chip:block" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-part="tick">
            <path d="M3.5 8.5l3 3 6-6.5" />
          </svg>
          <span data-part="label">{{ option.label }}</span>
          <span v-if="option.count !== undefined && option.count !== null" class="text-xs tabular-nums text-ink-muted group-has-checked/chip:text-on-primary" data-part="count">({{ option.count }})</span>
        </span>
      </label>
    </div>
  </fieldset>
</template>
