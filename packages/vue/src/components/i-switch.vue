<!--
  What it does: On/off control with a sliding knob, optional state text, and an optional title and description beside it.
  How to use it: props modelValue, valueOn, valueOff, textOn, textOff, title, desc, size, disabled, loading, colorOn, colorOff, showIcon, iconOn, iconOff, float; slots none; events update:modelValue, change, toggle.
  Footprint: fixed, min-width 40px small, 44px default, 48px big, height 20px small, 24px default, 28px big.
  Needs: none.
  Docs: https://element.ispa.tech/components/switch
-->
<script setup lang="ts">
import { recipeClasses, switchRecipe } from '@ispa-tech/element-core'
import { computed, useAttrs, useId, type PropType } from 'vue'
import { useFormField } from '../form-field'

// Attributes are split by hand: aria-* name the button, everything else belongs to the root.
defineOptions({ name: 'ISwitch', inheritAttrs: false })

type Value = boolean | string | number

const props = defineProps({
  modelValue: { type: [Boolean, String, Number] as PropType<Value | null>, default: null },
  valueOn: { type: [Boolean, String, Number] as PropType<Value>, default: true },
  valueOff: { type: [Boolean, String, Number] as PropType<Value>, default: false },
  /** State text after the switch. With only `textOn`, it shows in both states. */
  textOn: { type: String, default: '' },
  textOff: { type: String, default: '' },
  /** Heading and help line before the switch. */
  title: { type: String, default: '' },
  desc: { type: String, default: '' },
  size: { type: String, default: 'default' },
  disabled: { type: Boolean, default: false },
  /** A request is running: a ring shows on the knob and the switch cannot be toggled. */
  loading: { type: Boolean, default: false },
  /** Track tone when on and when off. */
  colorOn: { type: String, default: 'success' },
  colorOff: { type: String, default: 'default' },
  /** Check or cross on the knob. */
  showIcon: { type: Boolean, default: false },
  /** @deprecated Font-icon class used instead of the drawn check. */
  iconOn: { type: String, default: '' },
  /** @deprecated Font-icon class used instead of the drawn cross. */
  iconOff: { type: String, default: '' },
  /** `right` lets the title block take the free space. */
  float: { type: String, default: 'left' },
})

const emit = defineEmits(['update:modelValue', 'change', 'toggle'])

const attrs = useAttrs()
const field = useFormField()
const id = useId()
const ids = { control: `${id}-control`, title: `${id}-title`, desc: `${id}-desc`, label: `${id}-label` }

const checked = computed(() => props.modelValue === props.valueOn)
const hasText = computed(() => Boolean(props.title || props.desc))
const label = computed(() => (checked.value ? props.textOn : props.textOff || props.textOn))
const classes = computed(() => {
  // An unknown name falls back to success when on, and to the default track when off.
  const tone = !checked.value ? props.colorOff : Object.hasOwn(switchRecipe.variants.tone!, props.colorOn) ? props.colorOn : 'success'
  const blocked = props.disabled || props.loading
  return recipeClasses(switchRecipe, {
    size: props.size,
    tone,
    'with-text': hasText.value,
    alone: !hasText.value,
    'float-right': props.float === 'right',
    bare: !label.value,
    on: checked.value,
    off: !checked.value,
    blocked,
    clickable: !blocked,
  })
})

// A value that is neither on nor off becomes a clean "off" (0.x behaviour that pages rely on).
if (props.modelValue !== props.valueOn && props.modelValue !== props.valueOff) emit('update:modelValue', props.valueOff)

const controlAttrs = computed(() => Object.fromEntries(Object.entries(attrs).filter(([name]) => name.startsWith('aria-'))))
const rootAttrs = computed(() => Object.fromEntries(Object.entries(attrs).filter(([name]) => !name.startsWith('aria-'))))
// Without a title or a name from the page, the switch takes the label of its form item, before the state text.
const itemLabel = computed(() => (props.title || attrs['aria-label'] ? undefined : field.labelledBy()))
const labelledBy = computed(() => [props.title ? ids.title : itemLabel.value, label.value && ids.label].filter(Boolean).join(' ') || undefined)
const describedBy = computed(() => field.describedBy(attrs['aria-describedby'] ?? (props.desc && ids.desc)))

// Loading is not `disabled`: the person who pressed the switch keeps the focus while it saves. In the capture phase, so the page gets no
// `click` of it either, as from a loading button.
function blockBusy(event: MouseEvent) {
  if (!props.loading) return
  event.preventDefault()
  event.stopImmediatePropagation()
}

function toggle(event: MouseEvent) {
  const next = checked.value ? props.valueOff : props.valueOn
  emit('update:modelValue', next)
  emit('change', event, next)
  // Only a person's toggle, with the value first: what a migrated 0.x `change` listener expects. It never
  // fires for the normalisation on mount.
  emit('toggle', next, event)
  field.onFieldChange()
}
</script>

<template>
  <div class="i-switch" :class="classes.root" v-bind="rootAttrs">
    <span v-if="hasText" :class="classes.parts.text" data-part="text">
      <span v-if="title" :id="ids.title" :class="classes.parts.title">{{ title }}</span>
      <span v-if="desc" :id="ids.desc" :class="classes.parts.desc">{{ desc }}</span>
    </span>
    <!-- A native button: Space and Enter toggle it, and `disabled` takes it out of the tab order. -->
    <button
      :id="ids.control"
      type="button"
      role="switch"
      :class="[classes.parts.control, field.invalid() ? 'ring-1 ring-danger' : null]"
      :aria-checked="checked ? 'true' : 'false'"
      :aria-labelledby="labelledBy"
      :aria-invalid="field.invalid()"
      :aria-required="field.required()"
      :aria-busy="loading ? 'true' : undefined"
      :aria-disabled="loading && !disabled ? 'true' : undefined"
      :disabled="disabled"
      v-bind="controlAttrs"
      :aria-describedby="describedBy"
      @click.capture="blockBusy"
      @click="toggle"
      @blur="field.onFieldBlur()"
    >
      <span
        :class="classes.parts.track"
        aria-hidden="true"
        data-part="track"
      />
      <span
        :class="classes.parts.knob"
        aria-hidden="true"
        data-part="knob"
      >
        <span
          v-if="loading"
          :class="classes.parts.spinner"
          aria-hidden="true"
          data-part="spinner"
        />
        <template v-else-if="showIcon">
          <span
            :class="classes.parts['icon-off']"
            aria-hidden="true"
            data-part="icon"
          >
            <i v-if="iconOff" :class="iconOff" />
            <svg v-else :class="classes.parts.glyph" fill="none" viewBox="0 0 12 12">
              <path d="M4 8l2-2m0 0l2-2M6 6L4 4m2 2l2 2" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </span>
          <span
            :class="classes.parts['icon-on']"
            aria-hidden="true"
            data-part="icon"
          >
            <i v-if="iconOn" :class="iconOn" />
            <svg v-else :class="classes.parts.glyph" fill="currentColor" viewBox="0 0 12 12">
              <path d="M3.707 5.293a1 1 0 00-1.414 1.414l1.414-1.414zM5 8l-.707.707a1 1 0 001.414 0L5 8zm4.707-3.293a1 1 0 00-1.414-1.414l1.414 1.414zm-7.414 2l2 2 1.414-1.414-2-2-1.414 1.414zm3.414 2l4-4-1.414-1.414-4 4 1.414 1.414z" />
            </svg>
          </span>
        </template>
      </span>
    </button>
    <!-- A real label for the button, so a click on the text toggles the switch. -->
    <label
      v-if="label"
      :id="ids.label"
      :for="ids.control"
      :class="classes.parts.label"
    >
      {{ label }}
    </label>
  </div>
</template>
