<script setup lang="ts">
import { pickerOptionRecipe, pickerTimeRecipe, recipeClasses } from '@ispa-tech/element-core'
import { computed, nextTick, onMounted, ref, watch, type PropType } from 'vue'
import { useIspaConfig } from '../config'
import { focusSoon } from './focus'

// Hour, minute, second and AM/PM columns. Each column is a listbox; the arrow keys up and down move inside one,
// left and right go to the next column, Enter and Space choose. The panel owns no value: it reports a new `Date`.

const props = defineProps({
  value: { type: Date as PropType<Date | null>, default: null },
  /** The day of a time that is chosen without a value; today when it is left out. */
  day: { type: Date as PropType<Date | null>, default: null },
  /** The columns come from the format: `HH:mm` has hours and minutes only. */
  format: { type: String, default: 'HH:mm:ss' },
  use12Hours: { type: Boolean, default: false },
  hourStep: { type: Number, default: 1 },
  minuteStep: { type: Number, default: 1 },
  secondStep: { type: Number, default: 1 },
})
const emit = defineEmits<{ change: [Date] }>()

const config = useIspaConfig()
const t = (key: string, fallback: string) => config.t(`ispa.timepicker.${key}`, fallback)
const root = ref<HTMLElement | null>(null)
// Text in [brackets] is literal in a format: it does not switch a column on.
const tokens = computed(() => props.format.replace(/\[[^\]]*\]/g, ''))
const twelve = computed(() => props.use12Hours || /[Aa]/.test(tokens.value))
const has = computed(() => ({ hour: /[Hh]/.test(tokens.value), minute: /m/.test(tokens.value), second: /s/.test(tokens.value) }))

const base = () => {
  const n = props.day ?? new Date()
  return new Date(n.getFullYear(), n.getMonth(), n.getDate())
}
const current = computed(() => props.value ?? base())
const range = (count: number, step: number, first = 0) => Array.from({ length: Math.ceil(count / Math.max(1, step)) }, (_, i) => first + i * Math.max(1, step))
const pad = (n: number) => String(n).padStart(2, '0')
const pm = computed(() => current.value.getHours() >= 12)
const hours = computed(() => (twelve.value ? range(12, props.hourStep, 1) : range(24, props.hourStep)))
const columns = computed(() => {
  const h = current.value.getHours()
  const out: Array<{ name: string; label: string; options: Array<{ value: number | string; text: string }>; selected: number | string | null }> = []
  if (has.value.hour) out.push({ name: 'hour', label: t('hour', 'Hour'), options: hours.value.map((v) => ({ value: v, text: pad(v) })), selected: props.value ? (twelve.value ? h % 12 || 12 : h) : null })
  if (has.value.minute) out.push({ name: 'minute', label: t('minute', 'Minute'), options: range(60, props.minuteStep).map((v) => ({ value: v, text: pad(v) })), selected: props.value ? current.value.getMinutes() : null })
  if (has.value.second) out.push({ name: 'second', label: t('second', 'Second'), options: range(60, props.secondStep).map((v) => ({ value: v, text: pad(v) })), selected: props.value ? current.value.getSeconds() : null })
  if (twelve.value) out.push({ name: 'period', label: t('period', 'AM or PM'), options: ['AM', 'PM'].map((v) => ({ value: v, text: v })), selected: props.value ? (pm.value ? 'PM' : 'AM') : null })
  // The tab stop of a column: the chosen option, or the first one when nothing is chosen or the value is between the steps.
  return out.map((column) => ({ ...column, stop: Math.max(0, column.options.findIndex((o) => o.value === column.selected)) }))
})

function choose(name: string, value: number | string) {
  const c = current.value
  let h = c.getHours()
  let min = c.getMinutes()
  let s = c.getSeconds()
  if (name === 'hour') h = twelve.value ? (Number(value) % 12) + (pm.value ? 12 : 0) : Number(value)
  else if (name === 'minute') min = Number(value)
  else if (name === 'second') s = Number(value)
  else h = (h % 12) + (value === 'PM' ? 12 : 0)
  emit('change', new Date(c.getFullYear(), c.getMonth(), c.getDate(), h, min, s))
}

const optionsOf = (column: Element) => [...column.querySelectorAll<HTMLElement>('[role="option"]')]
const stopOf = (column: Element) => column.querySelector<HTMLElement>('[role="option"][tabindex="0"]')
function onKeydown(event: KeyboardEvent) {
  const option = (event.target as HTMLElement).closest<HTMLElement>('[role="option"]')
  const column = option?.parentElement
  if (!option || !column) return
  const list = optionsOf(column)
  const i = list.indexOf(option)
  let to: HTMLElement | undefined
  switch (event.key) {
    case 'ArrowDown': to = list[Math.min(i + 1, list.length - 1)]; break
    case 'ArrowUp': to = list[Math.max(i - 1, 0)]; break
    case 'Home': to = list[0]; break
    case 'End': to = list[list.length - 1]; break
    case 'ArrowRight':
    case 'ArrowLeft': {
      const cols = [...(root.value?.querySelectorAll('[role="listbox"]') ?? [])]
      const next = cols[cols.indexOf(column) + (event.key === 'ArrowRight' ? 1 : -1)]
      to = next ? stopOf(next) ?? undefined : undefined
      break
    }
    case 'Enter':
    case ' ':
      event.preventDefault()
      option.click()
      return
    default:
      return
  }
  event.preventDefault()
  to?.focus()
}

/** Bring the chosen option of every column into view. */
async function reveal() {
  await nextTick()
  for (const column of root.value?.querySelectorAll<HTMLElement>('[role="listbox"]') ?? []) {
    const chosen = column.querySelector<HTMLElement>('[aria-selected="true"]')
    if (chosen) column.scrollTop = chosen.offsetTop - column.offsetTop - 4
  }
}
onMounted(reveal)
watch(() => props.value, reveal)
defineExpose({ focus: async () => {
  await nextTick()
  focusSoon(() => {
    const column = root.value?.querySelector('[role="listbox"]')
    return column ? stopOf(column) : null
  })
} })

const look = recipeClasses(pickerTimeRecipe)
const optionClass = (selected: boolean) => recipeClasses(pickerOptionRecipe, { selected }).root
</script>

<template>
  <div ref="root" :class="look.root" data-part="time" @keydown="onKeydown">
    <div
      v-for="column in columns"
      :key="column.name"
      role="listbox"
      :aria-label="column.label"
      :data-column="column.name"
      :class="look.parts.column"
    >
      <div
        v-for="(option, i) in column.options"
        :key="option.value"
        role="option"
        :class="optionClass(column.selected === option.value)"
        :data-value="option.value"
        :tabindex="i === column.stop ? 0 : -1"
        :aria-selected="column.selected === option.value ? 'true' : 'false'"
        @click="choose(column.name, option.value)"
      >{{ option.text }}</div>
    </div>
  </div>
</template>
