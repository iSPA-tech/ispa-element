<!--
  What it does: Small label for a category or a state, in a preset or a custom colour, with an optional close button.
  How to use it: props color, closable, bordered; slots default, icon; events close.
  Footprint: fixed, height 22px.
  Needs: none.
  Docs: https://element.ispa.io/components/tag
-->
<script setup lang="ts">
import { cssColor } from '@ispa-tech/element-core'
import { computed, ref } from 'vue'
import { useIspaConfig } from '../config'
import { CLOSE_ICON } from '../icons'

defineOptions({ name: 'ITag' })

const props = defineProps({
  /** A state name, a palette name, or an opaque hex or rgb colour (`#1e3a8a`). */
  color: { type: String, default: 'default' },
  /** End with a close button. */
  closable: { type: Boolean, default: false },
  bordered: { type: Boolean, default: true },
})

const emit = defineEmits(['close'])

const config = useIspaConfig()

// Literal class names so the Tailwind scanner finds them. States use the status tokens; palette names are raw
// colours, as on the button, with their own dark values.
const TONES: Record<string, string> = {
  default: 'bg-surface-sunken text-ink border-border',
  success: 'bg-success-soft text-success-ink border-success/25',
  processing: 'bg-info-soft text-info-ink border-info/25',
  warning: 'bg-warning-soft text-warning-ink border-warning/25',
  error: 'bg-danger-soft text-danger-ink border-danger/25',
  magenta: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200 dark:bg-fuchsia-400/10 dark:text-fuchsia-400 dark:border-fuchsia-400/20',
  pink: 'bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-400/10 dark:text-pink-400 dark:border-pink-400/20',
  red: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-400/10 dark:text-red-400 dark:border-red-400/20',
  volcano: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-400/10 dark:text-orange-400 dark:border-orange-400/20',
  orange: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-400/10 dark:text-amber-400 dark:border-amber-400/20',
  gold: 'bg-yellow-50 text-yellow-700 border-yellow-200 dark:bg-yellow-400/10 dark:text-yellow-500 dark:border-yellow-400/20',
  yellow: 'bg-yellow-50 text-yellow-700 border-yellow-200 dark:bg-yellow-400/10 dark:text-yellow-500 dark:border-yellow-400/20',
  lime: 'bg-lime-50 text-lime-700 border-lime-200 dark:bg-lime-400/10 dark:text-lime-400 dark:border-lime-400/20',
  green: 'bg-green-50 text-green-700 border-green-200 dark:bg-green-400/10 dark:text-green-400 dark:border-green-400/20',
  cyan: 'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-400/10 dark:text-cyan-400 dark:border-cyan-400/20',
  blue: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-400/10 dark:text-blue-400 dark:border-blue-400/20',
  geekblue: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-400/10 dark:text-indigo-400 dark:border-indigo-400/20',
  purple: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-400/10 dark:text-purple-400 dark:border-purple-400/20',
}

/** `#rgb`, `#rrggbb` or an opaque `rgb(r, g, b)` as three 0..255 channels, or null when the value is something else. */
function channels(value: string): [number, number, number] | null {
  const hex = value.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)?.[1]
  if (hex) {
    const full = hex.length === 3 ? hex.replace(/./g, '$&$&') : hex
    return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as [number, number, number]
  }
  const rgb = value.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)\s*(?:[,/]\s*(?:1(?:\.0*)?|100%)\s*)?\)$/i)
  return rgb ? [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])] : null
}
/** WCAG relative luminance. */
function luminance([r, g, b]: [number, number, number]): number {
  const [x, y, z] = [r, g, b].map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)) as [number, number, number]
  return 0.2126 * x + 0.7152 * y + 0.0722 * z
}

/** A custom colour fills the tag. The text is black or white, whichever has more contrast: one of them always reaches 4.5:1. */
const custom = computed(() => {
  const color = Object.hasOwn(TONES, props.color) ? undefined : cssColor(props.color)
  const rgb = color ? channels(color) : null
  if (!rgb) return null
  const l = luminance(rgb)
  const onWhite = 1.05 / (l + 0.05)
  const onBlack = (l + 0.05) / 0.05
  return { backgroundColor: color, borderColor: color, color: onWhite >= onBlack ? '#ffffff' : '#000000' }
})
const tone = computed(() => (custom.value ? '' : Object.hasOwn(TONES, props.color) ? TONES[props.color] : TONES.default))

// Layout note (not in the template: a comment at its root would make the root a fragment): `me-2` is the 8px
// that 0.x tags keep after themselves, and pages rely on it.

// The tag hides itself on close unless the listener prevents it.
const visible = ref(true)
function close(event: MouseEvent) {
  emit('close', event)
  if (event.defaultPrevented) return
  // The button goes away with the tag, so the focus moves to the close button of the tag beside it.
  const button = event.currentTarget as HTMLElement
  if (document.activeElement === button) {
    const all = [...(button.parentElement?.parentElement?.querySelectorAll<HTMLElement>(':scope > .i-tag > [data-part="close"]') ?? [])]
    const at = all.indexOf(button)
    ;(all[at + 1] ?? all[at - 1])?.focus()
  }
  visible.value = false
}
</script>

<template>
  <span
    v-if="visible"
    class="i-tag me-2 inline-flex h-[22px] items-center gap-1 rounded-sm border px-[7px] text-xs/5 whitespace-nowrap"
    :class="[tone, bordered ? null : 'border-transparent']"
    :style="custom ?? undefined"
  >
    <slot name="icon" />
    <slot />
    <button
      v-if="closable"
      type="button"
      class="-me-1 inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-sm transition-colors duration-fast hover:bg-current/15 motion-reduce:transition-none"
      :aria-label="config.t('ispa.tag.close', 'Close')"
      data-part="close"
      @click="close"
    >
      <svg class="size-3" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path fill-rule="evenodd" clip-rule="evenodd" :d="CLOSE_ICON" />
      </svg>
    </button>
  </span>
</template>
