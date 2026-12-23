<!--
  What it does: On/off control with a sliding knob, optional state text, and an optional title and description beside it.
  How to use it: props modelValue, valueOn, valueOff, textOn, textOff, title, desc, size, disabled, loading, colorOn, colorOff, showIcon, iconOn, iconOff, float; slots none; events update:modelValue, change, toggle.
  Footprint: fixed, min-width 40px small, 44px default, 48px big, height 20px small, 24px default, 28px big.
  Needs: none.
  Docs: https://element.ispa.io/components/switch
-->
<script setup lang="ts">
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

// Literal class names so the Tailwind scanner finds them: track fill, and icon colour on the white knob.
const TONES: Record<string, { track: string; icon: string }> = {
  default: { track: 'bg-border-strong', icon: 'text-base-500' },
  secondary: { track: 'bg-ink-faint', icon: 'text-base-500' },
  primary: { track: 'bg-primary', icon: 'text-primary' },
  success: { track: 'bg-success', icon: 'text-success' },
  warning: { track: 'bg-warning', icon: 'text-warning' },
  danger: { track: 'bg-danger', icon: 'text-danger' },
  info: { track: 'bg-info', icon: 'text-info' },
}
// The knob travels 20px (translate-x-5) in every size.
const SIZES: Record<string, { control: string; track: string; knob: string }> = {
  // A slim track with the knob overlapping it.
  small: { control: 'h-5 w-10', track: 'inset-0.5', knob: 'start-0 top-0 size-5 border border-border' },
  default: { control: 'h-6 w-11', track: 'inset-0', knob: 'start-0.5 top-0.5 size-5' },
  big: { control: 'h-7 w-12', track: 'inset-0', knob: 'start-0.5 top-0.5 size-6 border border-border' },
}

const checked = computed(() => props.modelValue === props.valueOn)
const size = computed(() => SIZES[props.size] ?? SIZES.default!)
const tone = computed(() =>
  checked.value ? (TONES[props.colorOn] ?? TONES.success!) : (TONES[props.colorOff] ?? TONES.default!),
)
const hasText = computed(() => Boolean(props.title || props.desc))
const label = computed(() => (checked.value ? props.textOn : props.textOff || props.textOn))

// A value that is neither on nor off becomes a clean "off" (0.x behaviour that pages rely on).
if (props.modelValue !== props.valueOn && props.modelValue !== props.valueOff) emit('update:modelValue', props.valueOff)

const controlAttrs = computed(() => Object.fromEntries(Object.entries(attrs).filter(([name]) => name.startsWith('aria-'))))
const rootAttrs = computed(() => Object.fromEntries(Object.entries(attrs).filter(([name]) => !name.startsWith('aria-'))))
// Without a title or a name from the page, the switch takes the label of its form item, before the state text.
const itemLabel = computed(() => (props.title || attrs['aria-label'] ? undefined : field.labelledBy()))
const labelledBy = computed(() => [props.title ? ids.title : itemLabel.value, label.value && ids.label].filter(Boolean).join(' ') || undefined)
const describedBy = computed(() => field.describedBy(attrs['aria-describedby'] ?? (props.desc && ids.desc)))

function toggle(event: MouseEvent) {
  if (props.loading) return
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
  <div class="i-switch items-center justify-between" :class="hasText ? 'flex' : 'inline-flex'" v-bind="rootAttrs">
    <span v-if="hasText" class="mr-3 flex flex-col" :class="float === 'right' ? 'grow' : null" data-part="text">
      <span v-if="title" :id="ids.title" class="block text-sm font-medium text-ink">{{ title }}</span>
      <span v-if="desc" :id="ids.desc" class="text-sm leading-normal text-ink-muted">{{ desc }}</span>
    </span>
    <!-- A native button: Space and Enter toggle it, and `disabled` takes it out of the tab order. -->
    <button
      :id="ids.control"
      type="button"
      role="switch"
      class="relative inline-flex shrink-0 cursor-pointer rounded-full disabled:cursor-not-allowed disabled:opacity-50"
      :class="[size.control, label ? null : 'mr-auto']"
      :aria-checked="checked ? 'true' : 'false'"
      :aria-labelledby="labelledBy"
      :aria-invalid="field.invalid()"
      :aria-busy="loading ? 'true' : undefined"
      :disabled="disabled || loading"
      v-bind="controlAttrs"
      :aria-describedby="describedBy"
      @click="toggle"
      @blur="field.onFieldBlur()"
    >
      <span
        class="absolute rounded-full transition-colors duration-base ease-standard motion-reduce:transition-none"
        :class="[size.track, tone.track]"
        aria-hidden="true"
        data-part="track"
      />
      <span
        class="absolute rounded-full bg-white shadow transition-[translate] duration-base ease-spring motion-reduce:transition-none"
        :class="[size.knob, checked ? 'translate-x-5 rtl:-translate-x-5' : null]"
        aria-hidden="true"
        data-part="knob"
      >
        <!-- motion-reduce: an endless turn never settles under the tokens clamp; the ring stands still there. -->
        <span
          v-if="loading"
          class="absolute inset-1 animate-spin rounded-full border-2 border-current border-r-transparent text-ink-faint motion-reduce:animate-none"
          aria-hidden="true"
          data-part="spinner"
        />
        <template v-else-if="showIcon">
          <span
            class="absolute inset-0 flex items-center justify-center transition-opacity duration-base ease-standard motion-reduce:transition-none"
            :class="[tone.icon, checked ? 'opacity-0' : 'opacity-100']"
            aria-hidden="true"
            data-part="icon"
          >
            <i v-if="iconOff" :class="iconOff" />
            <svg v-else class="size-3" fill="none" viewBox="0 0 12 12">
              <path d="M4 8l2-2m0 0l2-2M6 6L4 4m2 2l2 2" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </span>
          <span
            class="absolute inset-0 flex items-center justify-center transition-opacity duration-base ease-standard motion-reduce:transition-none"
            :class="[tone.icon, checked ? 'opacity-100' : 'opacity-0']"
            aria-hidden="true"
            data-part="icon"
          >
            <i v-if="iconOn" :class="iconOn" />
            <svg v-else class="size-3" fill="currentColor" viewBox="0 0 12 12">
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
      class="ml-3 mr-auto text-sm font-medium"
      :class="[checked ? 'text-ink' : 'text-ink-muted', disabled || loading ? 'cursor-not-allowed' : 'cursor-pointer']"
    >
      {{ label }}
    </label>
  </div>
</template>
