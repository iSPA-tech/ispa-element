<!--
  What it does: A set of pills to pick one value or several, such as a category filter, made of native radios or checkboxes so a plain form works without script.
  How to use it: props modelValue, options, multiple, name, label, hideLabel, size, wrap, autoSubmit; slots none; events update:modelValue, change.
  Footprint: fluid, height one row of chips at the control height (32px base, 28px sm); 44px and 36px on a touch screen, where sm keeps a 44px hit area; more rows when wrap is on.
  Needs: none.
  Docs: https://element.ispa.tech/components/chip-group
-->
<script setup lang="ts">
import { chipGroupItemRecipe, chipGroupRecipe, recipeClasses } from '@ispa-tech/element-core'
import { computed, useId, type PropType } from 'vue'
import { useFormField } from '../form-field'
import { useRestoredBoxes } from '../form-restored'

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
/** Chosen values without a chip, because their option is not loaded yet. They stay in the value, and a native form posts them. */
const others = computed(() => (props.multiple ? chosen.value.filter((v) => !props.options.some((o) => String(o.value) === String(v))) : []))
const isChecked = (value: ChipValue) => chosen.value.some((v) => String(v) === String(value))
useRestoredBoxes((input) => isChecked(input.value))

function onChange(option: ChipOption, event: Event) {
  const input = event.target as HTMLInputElement
  if (option.disabled) return
  let next: ChipValue | ChipValue[]
  if (props.multiple) {
    // Option order, whatever order the chips were chosen in, after the values without a chip.
    next = [...others.value, ...props.options.filter((o) => (o === option ? input.checked : isChecked(o.value))).map((o) => o.value)]
  } else {
    next = option.value
  }
  emit('update:modelValue', next)
  emit('change', next)
  field.onFieldChange()
  if (props.autoSubmit) input.closest('form')?.requestSubmit()
}

const look = computed(() => recipeClasses(chipGroupRecipe, { size: props.size, rows: props.wrap ? 'wrap' : 'scroll', 'label-hidden': props.hideLabel }))
const item = computed(() => recipeClasses(chipGroupItemRecipe, { size: props.size }))
</script>

<template>
  <fieldset class="i-chip-group" :class="look.root" :data-size="size" :data-wrap="wrap ? 'true' : 'false'" v-bind="$attrs" :aria-describedby="field.describedBy($attrs['aria-describedby'])" @focusout="field.onFocusout">
    <legend :class="look.parts.legend" data-part="legend">{{ label }}</legend>
    <template v-if="name"><input v-for="value in others" :key="String(value)" type="hidden" :name="inputName" :value="String(value)" /></template>
    <div :class="look.parts.list" data-part="list">
      <label v-for="option in options" :key="String(option.value)" class="group/chip" :class="item.root" data-part="chip">
        <input
          class="peer"
          :class="item.parts.input"
          :type="multiple ? 'checkbox' : 'radio'"
          :name="inputName"
          :value="String(option.value)"
          :checked="isChecked(option.value)"
          :disabled="option.disabled === true"
          :aria-invalid="multiple ? field.invalid() : undefined"
          @change="onChange(option, $event)"
        />
        <span :class="[item.parts.face, field.invalid() ? 'peer-not-checked:inset-ring-danger' : null]" data-part="face">
          <svg :class="item.parts.tick" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-part="tick">
            <path d="M3.5 8.5l3 3 6-6.5" />
          </svg>
          <span data-part="label">{{ option.label }}</span>
          <span v-if="option.count !== undefined && option.count !== null" :class="item.parts.count" data-part="count">({{ option.count }})</span>
        </span>
      </label>
    </div>
  </fieldset>
</template>
