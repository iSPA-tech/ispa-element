<!--
  What it does: A button that stays pressed or not, such as a like or a save, with an icon that fills when pressed, an optional count and a loading state for a save in flight.
  How to use it: props pressed, label, icon, count, loading, size; slots none; events update:pressed, change.
  Footprint: fluid, min-width the label, the icon and a count of at least three digits, height the height of the chosen button size.
  Needs: button.
  Docs: https://element.ispa.io/components/toggle-button
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch, type PropType } from 'vue'
import IButton from './i-button.vue'

defineOptions({ name: 'IToggleButton' })

const props = defineProps({
  /** On or off. Use `v-model:pressed`. */
  pressed: { type: Boolean, default: false },
  /** The name of the button. It never changes with the state. */
  label: { type: String, default: '' },
  /** `heart` (default), `bookmark` or `star`. */
  icon: { type: String, default: 'heart' },
  /** A number shown after the label; `null` shows none. The page owns it. */
  count: { type: Number as PropType<number | null>, default: null },
  /** A save is in flight: presses are ignored and the button is busy. */
  loading: { type: Boolean, default: false },
  /** A `button` size. */
  size: { type: String, default: 'sm' },
})
const emit = defineEmits<{ (e: 'update:pressed', value: boolean): void; (e: 'change', value: boolean): void }>()

// Outline paths on a 24px grid; the pressed form fills the same path.
const PATHS: Record<string, string> = {
  heart: 'M12 20.5s-7.5-4.6-9.2-9.3C1.6 7.9 3.7 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.3 0 5.4 3.4 4.2 6.7-1.7 4.7-9.2 9.3-9.2 9.3z',
  bookmark: 'M6 3.75h12a.75.75 0 01.75.75v16.5L12 16.5 5.25 21V4.5A.75.75 0 016 3.75z',
  star: 'M12 3.5l2.7 5.5 6 .9-4.35 4.2 1 6-5.35-2.85L6.65 20.1l1-6L3.3 9.9l6-.9L12 3.5z',
}
// Six dots, 60 degrees apart, 10px from the centre.
const DOTS = [
  '[--dx:0px] [--dy:-10px]',
  '[--dx:8.7px] [--dy:-5px]',
  '[--dx:8.7px] [--dy:5px]',
  '[--dx:0px] [--dy:10px]',
  '[--dx:-8.7px] [--dy:5px]',
  '[--dx:-8.7px] [--dy:-5px]',
]

const state = ref(props.pressed)
watch(
  () => props.pressed,
  (value) => (state.value = value),
)

// The burst belongs to a press by the visitor, so it is not played when the page sets the state.
const burst = ref(false)
let timer: ReturnType<typeof setTimeout> | null = null
onBeforeUnmount(() => timer && clearTimeout(timer))

const path = computed(() => PATHS[props.icon] ?? PATHS.heart)
const tone = computed(() => (props.icon === 'heart' ? 'aria-pressed:text-danger-ink' : 'aria-pressed:text-primary-ink'))

function onClick() {
  if (props.loading) return
  state.value = !state.value
  if (timer) clearTimeout(timer)
  burst.value = state.value
  if (burst.value) timer = setTimeout(() => (burst.value = false), 400)
  emit('update:pressed', state.value)
  emit('change', state.value)
}
</script>

<template>
  <IButton
    class="i-toggle-button group"
    :class="[tone, loading ? 'cursor-progress opacity-70' : '']"
    :size="size"
    :aria-pressed="state ? 'true' : 'false'"
    :aria-busy="loading ? 'true' : undefined"
    :data-burst="burst ? 'true' : 'false'"
    @click="onClick"
  >
    <template #icon>
      <span class="relative grid size-4 place-items-center" aria-hidden="true" data-part="icon">
        <svg
          class="size-4 fill-transparent group-aria-pressed:fill-current expressive:motion-safe:group-data-[burst=true]:animate-toggle-pop"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width="1.75"
          stroke-linejoin="round"
          stroke-linecap="round"
        >
          <path :d="path" />
        </svg>
        <span
          v-for="(dot, index) in DOTS"
          :key="index"
          :class="['pointer-events-none absolute top-1/2 left-1/2 -mt-0.5 -ml-0.5 size-1 rounded-full bg-current opacity-0 expressive:motion-safe:group-data-[burst=true]:animate-toggle-burst', dot]"
          data-part="burst"
        />
      </span>
    </template>
    <span data-part="label">{{ label }}</span>
    <span v-if="count !== null" class="min-w-[3ch] text-start tabular-nums" data-part="count">{{ count }}</span>
  </IButton>
</template>
