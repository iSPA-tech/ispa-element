<!--
  What it does: Set of checkboxes that holds the list of chosen values.
  How to use it: props modelValue, options, disabled, name, look, max; slots default; events update:modelValue, change.
  Footprint: fluid.
  Needs: checkbox.
  Docs: https://element.ispa.tech/components/checkbox-group
-->
<script setup lang="ts">
import { ownDisplay } from '../control-size'
import { computed, provide, type PropType } from 'vue'
import { useIspaConfig } from '../config'
import { CHECKBOX_GROUP, normalizeOption, type ChoiceOption, type ChoiceValue } from '../choice-group'
import { useFormField } from '../form-field'
import ICheckbox from './i-checkbox.vue'

defineOptions({ name: 'ICheckboxGroup', inheritAttrs: false })

const props = defineProps({
  modelValue: { type: Array as PropType<ChoiceValue[] | null>, default: () => [] },
  /** Values, or `{ label, value, disabled }`. Without options, put `i-checkbox` elements with a `value` in the slot. */
  options: { type: Array as PropType<ChoiceOption[]>, default: () => [] },
  disabled: { type: Boolean, default: false },
  name: { type: String, default: '' },
  /** `default` (boxes) or `chip` (each option is a pill; a chosen pill fills with the primary colour and shows a tick). */
  look: { type: String, default: 'default' },
  /** The most boxes that can be chosen; 0 means no limit. Once reached the unchecked ones are disabled. */
  max: { type: Number, default: 0 },
})

const emit = defineEmits(['update:modelValue', 'change'])

const field = useFormField()
const config = useIspaConfig()
const chosen = computed(() => props.modelValue ?? [])
const items = computed(() => props.options.map(normalizeOption))
const chip = computed(() => props.look === 'chip')
const limit = computed(() => Math.max(0, Math.floor(props.max) || 0))
const full = computed(() => limit.value > 0 && chosen.value.length >= limit.value)
const maxText = computed(() => config.t('ispa.checkbox-group.max', 'You can choose up to {max}').replace('{max}', String(limit.value)))

provide(CHECKBOX_GROUP, {
  has: (value) => chosen.value.includes(value),
  toggle(value, checked) {
    // A value joins at the end and leaves in place: the order is the order of choosing.
    const next = checked ? (chosen.value.includes(value) ? chosen.value : [...chosen.value, value]) : chosen.value.filter((v) => v !== value)
    emit('update:modelValue', next)
    emit('change', next)
    field.onFieldChange()
  },
  disabled: () => props.disabled,
  name: () => props.name || undefined,
  look: () => props.look,
  locked: (value) => full.value && !chosen.value.includes(value),
})
</script>

<template>
  <div class="i-checkbox-group flex-wrap" :class="[chip ? 'gap-2' : 'gap-x-4 gap-y-2', ownDisplay($attrs.class, 'inline-flex')]" role="group" :data-look="look" v-bind="$attrs" :aria-labelledby="field.labelledBy($attrs)" :aria-describedby="field.describedBy($attrs['aria-describedby'])" @focusout="field.onFocusout">
    <slot>
      <ICheckbox v-for="item in items" :key="String(item.value)" :value="item.value" :disabled="item.disabled">{{ item.label }}</ICheckbox>
    </slot>
    <!-- The row is reserved from the start, so the text appearing moves nothing; the live region exists before it speaks. -->
    <p v-if="limit > 0" class="min-h-5 basis-full text-xs text-ink-muted" aria-live="polite" data-part="max">{{ full ? maxText : '' }}</p>
  </div>
</template>
