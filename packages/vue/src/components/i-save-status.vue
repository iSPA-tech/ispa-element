<!--
  What it does: A small line that says whether a form or document is saving, saved or failed, with a retry button after a failure.
  How to use it: props state, savedAt, locale; slots none; events retry.
  Footprint: fluid, height one line of text; the same in every state, with nothing visible in idle.
  Needs: none.
  Docs: https://element.ispa.tech/components/save-status
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch, type PropType } from 'vue'
import { relativeTime } from '@ispa-tech/element-core'
import { useIspaConfig } from '../config'

defineOptions({ name: 'ISaveStatus' })

const props = defineProps({
  /** `idle`, `saving`, `saved` or `error`. */
  state: { type: String as PropType<'idle' | 'saving' | 'saved' | 'error'>, default: 'idle' },
  /** When it was saved: an ISO 8601 string, epoch ms or a Date. Turns "Saved" into "Saved 2 minutes ago". */
  savedAt: { type: [String, Number, Date] as PropType<string | number | Date>, default: '' },
  /** BCP 47 locale for the relative time; empty takes the app locale. */
  locale: { type: String, default: '' },
})
const emit = defineEmits(['retry'])

const config = useIspaConfig()
const text = (key: string, fallback: string) => config.t(`ispa.save-status.${key}`, fallback)
const now = ref(Date.now())
let timer: ReturnType<typeof setInterval> | undefined

// The relative time is refreshed once a minute, only while a saved time is shown.
watch(
  () => [props.state, props.savedAt] as const,
  ([state, savedAt]) => {
    now.value = Date.now()
    if (timer !== undefined) clearInterval(timer)
    timer = state === 'saved' && savedAt !== '' ? setInterval(() => (now.value = Date.now()), 60_000) : undefined
  },
  { immediate: true },
)
onBeforeUnmount(() => timer !== undefined && clearInterval(timer))

const status = computed(() => {
  if (props.state === 'error') return text('error', 'Could not save')
  return props.state === 'saved' ? text('saved', 'Saved') : ''
})
// The time changes every minute, so it stays outside the live region and is not read out again and again.
const timed = computed(() => {
  if (props.state !== 'saved' || props.savedAt === '') return ''
  const when = relativeTime(props.savedAt, now.value, props.locale || config.locale())
  return when ? text('saved-at', 'Saved {time}').replace('{time}', when) : ''
})
</script>

<template>
  <div class="i-save-status inline-flex min-h-6 items-center gap-1.5 text-sm text-ink-muted data-[state=error]:text-danger-ink" :data-state="state">
    <svg v-if="state === 'saving'" class="size-4 animate-fade-in" aria-hidden="true" data-part="icon" viewBox="0 0 20 20" fill="none">
      <g class="origin-center animate-spin motion-reduce:animate-none"><circle cx="10" cy="10" r="7" stroke="currentColor" stroke-opacity=".25" stroke-width="2" /><path d="M17 10a7 7 0 00-7-7" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></g>
    </svg>
    <svg v-else-if="state === 'saved'" class="size-4 animate-fade-in text-success-mark" aria-hidden="true" data-part="icon" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" clip-rule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" /></svg>
    <svg v-else-if="state === 'error'" class="size-4 animate-fade-in text-danger-mark" aria-hidden="true" data-part="icon" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" clip-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z" /></svg>
    <span v-if="state === 'saving'" class="animate-fade-in" aria-hidden="true" data-part="saving">{{ text('saving', 'Saving…') }}</span>
    <span role="status" data-part="status" :class="timed ? 'sr-only' : undefined"><span v-if="status" :key="state" class="animate-fade-in">{{ status }}</span></span>
    <span v-if="timed" class="animate-fade-in" data-part="time">{{ timed }}</span>
    <button v-if="state === 'error'" type="button" class="animate-fade-in -my-1 rounded px-1 py-1 font-medium text-primary-ink underline underline-offset-2 hover:text-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus" data-part="retry" @click="emit('retry')">{{ text('retry', 'Retry') }}</button>
  </div>
</template>
