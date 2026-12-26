<!--
  What it does: Single-path SVG icon, looked up by name in the icon registry or drawn from a raw path.
  How to use it: props icon, path, size, label; slots none; events none.
  Footprint: fixed, min-width 24px, height 24px.
  Needs: none.
  Docs: https://element.ispa.tech/components/icon
-->
<script lang="ts">
// Module scope so each unknown name is reported once per page, not once per instance.
const warned = new Set<string>()
</script>

<script setup lang="ts">
import { computed, watchEffect } from 'vue'
import { useIspaConfig } from '../config'

defineOptions({ name: 'IIcon' })

const props = defineProps({
  icon: { type: String, default: 'reload-alert' },
  path: { type: String, default: undefined },
  size: { type: [String, Number], default: undefined },
  /** What the icon means, when no text beside it says so. Without it the icon is hidden from screen readers. */
  label: { type: String, default: '' },
})

const FALLBACK = 'reload-alert'
const { icons } = useIspaConfig()

const unknown = computed(() => !props.path && !!props.icon && !Object.hasOwn(icons, props.icon))
const resolved = computed(() => {
  if (props.path) return props.path
  if (!props.icon) return undefined
  // In production a wrong name draws nothing rather than an alert sign the visitor would read as one.
  if (unknown.value && process.env.NODE_ENV === 'production') return undefined
  return unknown.value ? icons[FALLBACK] : icons[props.icon]
})

// process.env.NODE_ENV survives the library build, so the consumer's bundler drops this branch in production.
if (process.env.NODE_ENV !== 'production') {
  watchEffect(() => {
    if (!unknown.value || warned.has(props.icon)) return
    warned.add(props.icon)
    console.warn(`[ispa-element] Unknown icon "${props.icon}". Register it through the plugin's icons option.`)
  })
}
</script>

<template>
  <svg v-if="resolved" class="cms-icon" :width="size || 24" :height="size || 24" viewBox="0 0 24 24" :role="label ? 'img' : undefined" :aria-label="label || undefined" :aria-hidden="label || $attrs['aria-label'] ? undefined : 'true'">
    <path :d="resolved" fill="currentColor" />
  </svg>
</template>
