<!--
  What it does: Choose light, dark or the system theme, remembered in the browser; or one button that flips between light and dark.
  How to use it: props variant, label; slots none; events change.
  Footprint: fixed, height segmented: three 28px options in a 36px track, 92px wide; toggle: a 36px square.
  Needs: none.
  Docs: https://element.ispa.tech/components/theme-switch
-->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { changeTheme, readTheme, resolveTheme, rovingKeys, watchSystemTheme, watchTheme, applyTheme, type ThemeChoice } from '@ispa-tech/element-core'
import { useIspaConfig } from '../config'
import { useExpressiveMotion } from '../composables/expressive'

defineOptions({ name: 'IThemeSwitch' })

const props = defineProps({
  /** `segmented` (Light, Dark, System) or `toggle` (one button for light and dark). */
  variant: { type: String, default: 'segmented' },
  /** The name of the group. Falls back to the string `ispa.theme-switch.label`. */
  label: { type: String, default: '' },
})
const emit = defineEmits<{ (e: 'change', choice: ThemeChoice): void }>()

const config = useIspaConfig()
const text = (key: string, fallback: string) => config.t(`ispa.theme-switch.${key}`, fallback)
const OPTIONS: Array<{ value: ThemeChoice; fallback: string }> = [
  { value: 'light', fallback: 'Light' },
  { value: 'dark', fallback: 'Dark' },
  { value: 'system', fallback: 'System' },
]
// Stroke icons for a 20 by 20 box.
const ICONS: Record<ThemeChoice, string> = {
  light: 'M10 6.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM10 2.5v1.5M10 16v1.5M2.5 10H4M16 10h1.5M4.7 4.7l1.06 1.06M14.24 14.24l1.06 1.06M4.7 15.3l1.06-1.06M14.24 5.76l1.06-1.06',
  dark: 'M17.25 11.5A7.25 7.25 0 118.5 2.75a5.75 5.75 0 008.75 8.75z',
  system: 'M3.5 3.5h13a1 1 0 011 1v8a1 1 0 01-1 1h-13a1 1 0 01-1-1v-8a1 1 0 011-1zM7 17h6M10 13.5V17',
}

const label = computed(() => props.label || text('label', 'Theme'))
const root = ref<HTMLElement | null>(null)
const choice = ref<ThemeChoice>('system')
const shown = ref<'light' | 'dark'>('light')
const reveal = useExpressiveMotion(() => root.value)

function sync() {
  shown.value = resolveTheme(choice.value)
}

function choose(next: ThemeChoice, from: Element | null) {
  const same = next === choice.value
  // A stored choice that the page never applied (no head script) is applied by a press on it.
  if (same && (next === 'system' || document.documentElement.dataset.theme === next)) return
  choice.value = next
  changeTheme(next, { from, reveal: reveal.value })
  sync()
  if (!same) emit('change', next)
}

function onKeydown(event: KeyboardEvent, index: number) {
  const to = rovingKeys(event, index, OPTIONS.length)
  if (to === null) return
  event.preventDefault()
  const buttons = root.value?.querySelectorAll<HTMLElement>('[role="radio"]')
  choose(OPTIONS[to]!.value, buttons?.[to] ?? null)
  void nextTick(() => buttons?.[to]?.focus())
}

let stop: Array<() => void> = []
onMounted(() => {
  // The stored choice is shown, not applied: applying it before the first paint is the job of the head script.
  choice.value = readTheme()
  sync()
  stop = [
    watchSystemTheme(() => {
      if (choice.value !== 'system') return
      applyTheme('system')
      sync()
    }),
    // Another switch on the page changed the theme.
    watchTheme((next) => {
      choice.value = next
      sync()
    }),
  ]
})
onBeforeUnmount(() => stop.forEach((off) => off()))

const RADIO =
  'grid size-7 pointer-coarse:size-9 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-ink-muted transition-colors duration-fast ease-standard hover:text-ink aria-checked:bg-surface aria-checked:text-primary-ink aria-checked:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus motion-reduce:transition-none'
const TOGGLE =
  'grid size-9 pointer-coarse:size-11 cursor-pointer place-items-center rounded-full border border-border bg-surface text-ink transition-colors duration-fast ease-standard hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none'
</script>

<template>
  <button
    v-if="variant === 'toggle'"
    ref="root"
    type="button"
    class="i-theme-switch"
    :class="TOGGLE"
    :aria-pressed="shown === 'dark' ? 'true' : 'false'"
    :aria-label="`${label}: ${text('dark', 'Dark')}`"
    @click="choose(shown === 'dark' ? 'light' : 'dark', $event.currentTarget as Element)"
  >
    <svg class="size-5" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-part="icon"><path :d="ICONS[shown]" /></svg>
  </button>
  <div v-else ref="root" role="radiogroup" :aria-label="label" class="i-theme-switch inline-flex h-9 pointer-coarse:h-11 items-center rounded-full bg-surface-sunken p-1 inset-ring inset-ring-border">
    <button
      v-for="(option, index) in OPTIONS"
      :key="option.value"
      type="button"
      role="radio"
      :class="RADIO"
      :aria-checked="choice === option.value ? 'true' : 'false'"
      :aria-label="text(option.value, option.fallback)"
      :title="text(option.value, option.fallback)"
      :tabindex="choice === option.value ? 0 : -1"
      data-part="option"
      @click="choose(option.value, $event.currentTarget as Element)"
      @keydown="onKeydown($event, index)"
    >
      <svg class="size-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-part="icon"><path :d="ICONS[option.value]" /></svg>
    </button>
  </div>
</template>
