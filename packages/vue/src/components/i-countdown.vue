<!--
  What it does: The time left until a date, in days, hours, minutes and seconds, ticking every second, with the date written below for visitors without JavaScript.
  How to use it: props to, units, label, showDate, locale, look; slots none; events finish.
  Footprint: fluid, height the number boxes plus their unit words, and one line for the date; the same in the ended state.
  Needs: none.
  Docs: https://element.ispa.io/components/countdown
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch, type PropType } from 'vue'
import { countdownTarget, countdownWords, startCountdown, type CountdownResult, type CountdownUnit } from '@ispa-tech/element-core'
import { useIspaConfig } from '../config'

defineOptions({ name: 'ICountdown' })

const ORDER: CountdownUnit[] = ['days', 'hours', 'minutes', 'seconds']
const props = defineProps({
  /** The moment to count down to: an ISO 8601 string with an offset, epoch ms or a Date. Required. */
  to: { type: [String, Number, Date] as PropType<string | number | Date>, required: true },
  /** The boxes to show. The largest one listed takes the remainder. */
  units: { type: Array as PropType<CountdownUnit[]>, default: () => ['days', 'hours', 'minutes', 'seconds'] },
  /** Accessible name. Falls back to the string `ispa.countdown.label`. */
  label: { type: String, default: '' },
  /** Write the target date under the boxes. */
  showDate: { type: Boolean, default: true },
  /** BCP 47 locale for the date and the words; empty takes the app locale. */
  locale: { type: String, default: '' },
  /** `default` shows plain number boxes; `flip` shows each unit as a card with two digits, and a changed digit turns under the expressive preset. */
  look: { type: String as PropType<'default' | 'flip'>, default: 'default' },
})
const emit = defineEmits(['finish'])

const config = useIspaConfig()
const tag = computed(() => props.locale || config.locale())
const text = (key: string, fallback: string) => config.t(`ispa.countdown.${key}`, fallback)
const name = computed(() => props.label || text('label', 'Countdown'))
const target = computed(() => countdownTarget(props.to))
const listed = computed(() => ORDER.filter((u) => props.units.includes(u)))
const WORD: Record<CountdownUnit, string> = { days: 'Days', hours: 'Hours', minutes: 'Minutes', seconds: 'Seconds' }

const result = ref<CountdownResult | null>(null)
const ended = computed(() => result.value?.done === true)
const spoken = ref('')
let spokenAt = 0
let spokenWords = ''
let stop: (() => void) | null = null

const pad = (n: number) => String(n).padStart(2, '0')
const shown = (u: CountdownUnit) => (result.value ? pad(result.value.parts[u] ?? 0) : '--')
/** The two digits of a box, so that only a changed digit turns in the flip look. A value over 99 keeps all its digits. */
const digits = (u: CountdownUnit) => shown(u).split('')

const iso = computed(() => (Number.isFinite(new Date(target.value).getTime()) ? new Date(target.value).toISOString() : ''))
const dateText = computed(() =>
  iso.value
    ? new Intl.DateTimeFormat(tag.value, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }).format(target.value)
    : '',
)

// The spoken text changes at most once a minute: when the minute part changes, or (seconds only) after 60s.
function speak(r: CountdownResult) {
  if (r.done) {
    spoken.value = ''
    return
  }
  const words = countdownWords(r.parts, tag.value)
  const coarse = listed.value.some((u) => u !== 'seconds')
  if (!spoken.value || (coarse ? words !== spokenWords : Date.now() - spokenAt >= 60_000)) {
    spokenWords = words
    spokenAt = Date.now()
    spoken.value = text('left', '{time} left').replace('{time}', words)
  }
}

function start() {
  stop?.()
  spoken.value = ''
  spokenWords = ''
  if (!Number.isFinite(target.value) && process.env.NODE_ENV !== 'production') {
    console.warn('[ispa-element] i-countdown needs `to` to be an ISO 8601 date with an offset, epoch ms or a Date; it shows the ended state.')
  }
  const before = result.value
  result.value = null
  stop = startCountdown(
    target.value,
    (r) => {
      const was = result.value ?? before
      result.value = r
      speak(r)
      if (r.done && was && !was.done) emit('finish')
    },
    listed.value,
  )
}

onMounted(start)
watch([target, listed], () => stop && start())
onBeforeUnmount(() => stop?.())
</script>

<template>
  <div class="i-countdown" role="timer" :aria-label="name" :data-state="ended ? 'ended' : 'running'" :data-look="look">
    <div class="relative">
      <div class="flex flex-wrap gap-2 data-[ended=true]:invisible" :data-ended="ended" aria-hidden="true">
        <div v-for="u in listed" :key="u" class="flex flex-col items-center gap-1" data-part="unit">
          <span
            v-if="look === 'flip'"
            class="relative flex h-16 min-w-14 items-center justify-center overflow-hidden rounded-lg bg-surface-sunken px-2 text-3xl font-semibold tabular-nums text-ink inset-ring inset-ring-border before:absolute before:inset-x-0 before:top-1/2 before:h-px before:bg-border"
            data-part="value"
          >
            <span v-for="(digit, i) in digits(u)" :key="`${i}${digit}`" class="relative inline-block expressive:animate-flip" data-part="digit">{{ digit }}</span>
          </span>
          <span v-else class="grid h-14 min-w-14 place-items-center overflow-hidden rounded-lg bg-surface-sunken px-2 text-2xl font-semibold tabular-nums text-ink inset-ring inset-ring-border" data-part="value">
            <span :key="shown(u)" class="expressive:animate-count">{{ shown(u) }}</span>
          </span>
          <span class="text-xs text-ink-muted" data-part="unit-label">{{ text(u, WORD[u]) }}</span>
        </div>
      </div>
      <p v-if="ended" class="absolute inset-0 flex items-center text-lg font-semibold text-ink" data-part="ended">{{ text('ended', 'Ended') }}</p>
    </div>
    <span v-if="!ended" class="sr-only" data-part="summary">{{ spoken }}</span>
    <p v-if="showDate && iso" class="mt-2 text-sm text-ink-muted" data-part="date"><time :datetime="iso">{{ dateText }}</time></p>
  </div>
</template>
