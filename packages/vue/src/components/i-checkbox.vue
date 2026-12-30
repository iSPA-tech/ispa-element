<!--
  What it does: Box to tick, on its own for a yes or no, or inside a checkbox group for one of several values.
  How to use it: props modelValue, value, disabled, indeterminate, name; slots default; events update:modelValue, change.
  Footprint: fixed, min-width 16px box, plus the label, height 16px box; the row is one line of text.
  Needs: none.
  Docs: https://element.ispa.tech/components/checkbox
-->
<script setup lang="ts">
import { checkboxRecipe, recipeClasses } from '@ispa-tech/element-core'
import { NATIVE_CONTROL_RESET } from '../control-size'
import { computed, inject, onMounted, ref, useAttrs, useSlots, watch, type PropType } from 'vue'
import { CHECKBOX_GROUP, type ChoiceValue } from '../choice-group'
import { useFormField } from '../form-field'
import { useRestoredBoxes } from '../form-restored'

// class and style go to the label; every other attribute goes to the native checkbox.
defineOptions({ name: 'ICheckbox', inheritAttrs: false })

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  /** Inside a group: the value this box adds to the group's list. */
  value: { type: [String, Number, Boolean] as PropType<ChoiceValue | null>, default: null },
  disabled: { type: Boolean, default: false },
  /** Some, not all, of what this box stands for is chosen. It shows a bar and is announced as mixed. */
  indeterminate: { type: Boolean, default: false },
  name: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue', 'change'])

const { root: ROW, parts: PART } = recipeClasses(checkboxRecipe)

const attrs = useAttrs()
const slots = useSlots()
const group = inject(CHECKBOX_GROUP, null)
// A box in a group reports through the group; a box on its own reports to the form item itself.
const field = useFormField()

const input = ref<HTMLInputElement | null>(null)
const inGroup = computed(() => group !== null && props.value !== null)
const checked = computed(() => (inGroup.value ? group!.has(props.value!) : props.modelValue))
useRestoredBoxes(() => checked.value, () => input.value)
const isDisabled = computed(() => props.disabled || (group?.disabled() ?? false) || (inGroup.value && group!.locked(props.value!)))
const chip = computed(() => group?.look() === 'chip')

// `indeterminate` is a property of the element, not an attribute.
const syncIndeterminate = () => {
  if (input.value) input.value.indeterminate = props.indeterminate
}
onMounted(syncIndeterminate)
watch(() => props.indeterminate, syncIndeterminate)

function onChange(event: Event) {
  const next = (event.target as HTMLInputElement).checked
  if (inGroup.value) group!.toggle(props.value!, next)
  else emit('update:modelValue', next)
  emit('change', event)
  if (!group) field.onFieldChange()
}

const inputAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs
  // In a group the group carries the name and the message; the slot is the name of a box on its own.
  return {
    ...rest,
    'aria-invalid': (rest['aria-invalid'] as 'true' | undefined) ?? field.invalid(),
    // In a group the whole group is what is required, not each box.
    'aria-required': group ? undefined : field.required(),
    ...(group ? {} : { 'aria-describedby': field.describedBy(rest['aria-describedby']), ...(slots.default ? {} : { 'aria-labelledby': field.labelledBy(rest) }) }),
  }
})

// The hover variant is said too, or the neutral hover would win over the red ring.
const BOX_ERROR = 'not-checked:not-indeterminate:inset-ring-danger enabled:not-checked:not-indeterminate:hover:inset-ring-danger'
const CHIP_ERROR = 'not-has-checked:inset-ring-danger not-has-disabled:not-has-checked:hover:inset-ring-danger'

defineExpose({ focus: () => input.value?.focus(), blur: () => input.value?.blur(), input })
</script>

<template>
  <!-- Chip look (from the group): a pill around a native checkbox that is hidden from the eye, not from the keyboard or a form. -->
  <label
    v-if="chip"
    class="i-checkbox i-checkbox-chip relative inline-flex min-h-(--control-h) items-center gap-1.5 rounded-full bg-surface px-3 pointer-coarse:min-h-11 pointer-coarse:px-4 py-1.5 text-sm text-ink inset-ring inset-ring-border-strong transition-colors duration-fast ease-standard has-checked:bg-primary has-checked:text-on-primary has-checked:inset-ring-primary has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus has-disabled:cursor-not-allowed has-disabled:opacity-50 not-has-disabled:cursor-pointer not-has-disabled:not-has-checked:hover:inset-ring-ink-faint/60 motion-reduce:transition-none forced-colors:border forced-colors:border-[CanvasText] forced-colors:has-disabled:border-[GrayText]"
    :class="[field.invalid() ? CHIP_ERROR : null, attrs.class]"
    :style="attrs.style as never"
    data-part="chip"
  >
    <input
      ref="input"
      class="peer sr-only"
      v-bind="inputAttrs"
      type="checkbox"
      :name="name || group?.name() || undefined"
      :value="value ?? undefined"
      :checked="checked"
      :disabled="isDisabled"
      @change="onChange"
    />
    <svg class="hidden size-4 shrink-0 peer-checked:block" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-part="tick">
      <path d="M3.5 8.5l3 3 6-6.5" />
    </svg>
    <span v-if="$slots.default" data-part="label"><slot /></span>
  </label>
  <label v-else class="i-checkbox" :class="[ROW, attrs.class]" :style="attrs.style as never">
    <span :class="PART.box">
      <input
        ref="input"
        class="peer"
        :class="[PART.input, NATIVE_CONTROL_RESET, field.invalid() ? BOX_ERROR : null]"
        v-bind="inputAttrs"
        type="checkbox"
        :name="name || group?.name() || undefined"
        :value="value ?? undefined"
        :checked="checked"
        :disabled="isDisabled"
        :aria-checked="indeterminate ? 'mixed' : undefined"
        @change="onChange"
        @blur="!group && field.onFieldBlur()"
      />
      <!-- The mark is drawn over the box: a tick when checked, a bar when indeterminate. -->
      <svg :class="PART.tick" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-part="tick">
        <path :class="PART['tick-path']" d="M4 8.5l2.5 2.5L12 5.5" />
      </svg>
      <svg :class="PART.bar" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" data-part="bar">
        <path d="M4.5 8h7" />
      </svg>
    </span>
    <span v-if="$slots.default" data-part="label"><slot /></span>
  </label>
</template>
