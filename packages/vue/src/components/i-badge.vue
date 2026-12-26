<!--
  What it does: Small pill label in a status colour, with an optional leading dot and an optional remove button.
  How to use it: props variant, size, dot, dismissible; slots default; events click, dismiss.
  Footprint: fixed, height 20px sm, 24px md, 32px lg.
  Needs: none.
  Docs: https://element.ispa.tech/components/badge
-->
<script setup lang="ts">
import { badgeRecipe, recipeClasses, recipeValue } from '@ispa-tech/element-core'
import { computed, useId } from 'vue'
import { useIspaConfig } from '../config'

defineOptions({ name: 'IBadge' })

const props = defineProps({
  /** Null: the 0.x `type` when it is given, else `default`. */
  variant: { type: String, default: null },
  size: { type: String, default: 'md' },
  /** Leading dot in the text colour. */
  dot: { type: Boolean, default: false },
  /** End with a remove button. */
  dismissible: { type: Boolean, default: false },
  /** @deprecated 0.x name of `variant`. */
  type: { type: String, default: undefined },
  /** @deprecated 0.x name of `dismissible`. */
  dismiss: { type: Boolean, default: false },
})

// `click` is declared, so a listener on the badge only hears the remove button (0.x behaviour).
const emit = defineEmits(['click', 'dismiss'])

const config = useIspaConfig()
const removeId = useId()
const labelId = useId()

// The new prop wins; the 0.x alias applies while `variant` is not given. Unknown values render as default (see `recipeValue`).
const large = computed(() => recipeValue(badgeRecipe, 'size', props.size) === 'lg')
const canDismiss = computed(() => props.dismissible || props.dismiss)
const classes = computed(() =>
  recipeClasses(badgeRecipe, {
    variant: props.variant ?? props.type,
    size: props.size,
    dismissible: canDismiss.value,
    dot: props.dot && !large.value,
    'dot-lg': props.dot && large.value,
  }),
)

function remove(event: MouseEvent) {
  emit('click', event)
  emit('dismiss', event)
}
</script>

<template>
  <span class="i-badge" :class="classes.root">
    <svg
      v-if="dot"
      :class="classes.parts.dot"
      fill="currentColor"
      viewBox="0 0 8 8"
      aria-hidden="true"
    >
      <circle cx="4" cy="4" r="3" />
    </svg>
    <!-- `contents` changes no layout; it only gives the remove button the text to name. -->
    <span v-if="canDismiss" :id="labelId" class="contents"><slot /></span>
    <slot v-else />
    <button
      v-if="canDismiss"
      :id="removeId"
      type="button"
      :class="classes.parts.remove"
      :aria-label="config.t('ispa.badge.remove', 'Remove')"
      :aria-labelledby="`${removeId} ${labelId}`"
      @click="remove"
    >
      <svg :class="classes.parts['remove-icon']" stroke="currentColor" fill="none" viewBox="0 0 8 8" aria-hidden="true">
        <path stroke-linecap="round" stroke-width="1.5" d="M1 1l6 6m0-6L1 7" />
      </svg>
    </button>
  </span>
</template>
