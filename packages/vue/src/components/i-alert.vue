<!--
  What it does: Inline message in a status colour, with an icon, an optional title and an optional dismiss button.
  How to use it: props modelValue, variant, title, dismissible, accent, message, description, showIcon, headingLevel; slots default, title, action; events update:modelValue, close.
  Footprint: fluid, height 40px with a message only, 88px with a title and a description, no outer margin.
  Needs: none.
  Docs: https://element.ispa.tech/components/alert
-->
<script setup lang="ts">
import { alertRecipe, recipeClasses, recipeValue, releaseFocus } from '@ispa-tech/element-core'
import { computed, ref, useSlots, watch } from 'vue'
import { useIspaConfig } from '../config'
import { CLOSE_ICON, STATUS_ICONS } from '../icons'

defineOptions({ name: 'IAlert' })

const props = defineProps({
  /** Visible state (`v-model`). */
  modelValue: { type: Boolean, default: true },
  variant: { type: String, default: 'default' },
  /** Short heading, rendered as text. The `title` slot overrides it. */
  title: { type: String, default: '' },
  /** Show a button that hides the alert. */
  dismissible: { type: Boolean, default: false },
  /** Left border in the variant colour. */
  accent: { type: Boolean, default: false },
  /** The 0.x text: the message itself, or the heading when there is a description or slot content. */
  message: { type: String, default: '' },
  /** The 0.x text under the heading. The default slot overrides it. */
  description: { type: String, default: '' },
  /** False leaves the icon out. */
  showIcon: { type: Boolean, default: true },
  /** The level of the title in the outline of the page, 1 to 6. The size does not change. */
  headingLevel: { type: Number, default: 3 },
  /** @deprecated 0.x name of `variant`. */
  type: { type: String, default: undefined },
  /** @deprecated 0.x name of `dismissible`. */
  dismiss: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'close'])

const config = useIspaConfig()
const slots = useSlots()

// The new prop wins; the 0.x alias applies while `variant` is at its default. Unknown values render as default.
const variant = computed(() => {
  const asked = props.variant !== 'default' ? props.variant : (props.type ?? 'default')
  // `error` is the 0.x name of `danger`.
  return recipeValue(alertRecipe, 'tone', asked === 'error' ? 'danger' : asked)
})
const canDismiss = computed(() => props.dismissible || props.dismiss)
// With a description or slot content, `message` is the heading; alone it is the message, in normal weight, as
// the 0.x alert shows it.
const hasBody = computed(() => Boolean(props.description || slots.default))
const heading = computed(() => props.title || (hasBody.value ? props.message : ''))
const hasTitle = computed(() => Boolean(heading.value || slots.title))
// A title makes the large box (`with-description`): 24px icon, 16px heading.
const rich = computed(() => hasTitle.value)
const classes = computed(() =>
  recipeClasses(alertRecipe, {
    tone: variant.value,
    layout: rich.value ? 'rich' : 'plain',
    accent: props.accent,
    beside: props.showIcon && !rich.value,
    'beside-rich': props.showIcon && rich.value,
    acting: Boolean(slots.action),
    pushed: !slots.action,
  }),
)
// Announced at once only when the person must act.
const role = computed(() => (variant.value === 'danger' || variant.value === 'warning' ? 'alert' : 'status'))

// Local state, so the alert also hides when no v-model is bound.
const visible = ref(props.modelValue)
watch(
  () => props.modelValue,
  (next) => {
    visible.value = next
  },
)

// The dismiss button goes away with the alert: the focus returns to where it came from.
const root = ref<HTMLElement | null>(null)
let returnTo: HTMLElement | null = null
function onFocusIn(event: FocusEvent) {
  const from = event.relatedTarget
  if (from instanceof HTMLElement && !root.value?.contains(from)) returnTo = from
}

function close(event: MouseEvent) {
  if (root.value) releaseFocus(root.value, returnTo)
  visible.value = false
  emit('update:modelValue', false)
  emit('close', event)
}
</script>

<template>
  <div
    v-if="visible"
    ref="root"
    @focusin="onFocusIn"
    class="i-alert"
    :class="classes.root"
    :role="role"
  >
    <div :class="classes.parts.row">
      <svg v-if="showIcon" :class="classes.parts.icon" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path fill-rule="evenodd" clip-rule="evenodd" :d="STATUS_ICONS[variant] ?? STATUS_ICONS.default" />
      </svg>
      <div :class="classes.parts.body">
        <component :is="`h${[1, 2, 3, 4, 5, 6].includes(headingLevel) ? headingLevel : 3}`" v-if="hasTitle" :class="classes.parts.title" data-part="title">
          <slot name="title">{{ heading }}</slot>
        </component>
        <div :class="classes.parts.message" data-part="message">
          <slot>{{ description || (hasTitle ? '' : message) }}</slot>
        </div>
      </div>
      <div v-if="$slots.action" :class="classes.parts.action" data-part="action"><slot name="action" /></div>
      <div v-if="canDismiss" :class="classes.parts.end">
        <div :class="classes.parts.pull">
          <button
            type="button"
            :class="classes.parts.dismiss"
            :aria-label="config.t('ispa.alert.dismiss', 'Dismiss')"
            @click="close"
          >
            <svg :class="classes.parts['dismiss-icon']" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path fill-rule="evenodd" clip-rule="evenodd" :d="CLOSE_ICON" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
