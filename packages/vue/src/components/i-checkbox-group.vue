<!--
  What it does: Set of checkboxes that holds the list of chosen values.
  How to use it: props modelValue, options, disabled, name; slots default; events update:modelValue, change.
  Footprint: fluid.
  Needs: checkbox.
  Docs: https://element.ispa.io/components/checkbox-group
-->
<script setup lang="ts">
import { ownDisplay } from '../control-size'
import { computed, provide, type PropType } from 'vue'
import { CHECKBOX_GROUP, normalizeOption, type ChoiceOption, type ChoiceValue } from '../choice-group'
import { useFormField } from '../form-field'
import ICheckbox from './i-checkbox.vue'

defineOptions({ name: 'ICheckboxGroup' })

const props = defineProps({
  modelValue: { type: Array as PropType<ChoiceValue[]>, default: () => [] },
  /** Values, or `{ label, value, disabled }`. Without options, put `i-checkbox` elements with a `value` in the slot. */
  options: { type: Array as PropType<ChoiceOption[]>, default: () => [] },
  disabled: { type: Boolean, default: false },
  name: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue', 'change'])

const field = useFormField()
const items = computed(() => props.options.map(normalizeOption))

provide(CHECKBOX_GROUP, {
  has: (value) => props.modelValue.includes(value),
  toggle(value, checked) {
    // A value joins at the end and leaves in place: the order is the order of choosing.
    const next = checked ? (props.modelValue.includes(value) ? props.modelValue : [...props.modelValue, value]) : props.modelValue.filter((v) => v !== value)
    emit('update:modelValue', next)
    emit('change', next)
    field.onFieldChange()
  },
  disabled: () => props.disabled,
  name: () => props.name || undefined,
})
</script>

<template>
  <div class="i-checkbox-group flex-wrap gap-x-4 gap-y-2" :class="ownDisplay($attrs.class, 'inline-flex')" role="group">
    <slot>
      <ICheckbox v-for="item in items" :key="String(item.value)" :value="item.value" :disabled="item.disabled">{{ item.label }}</ICheckbox>
    </slot>
  </div>
</template>
