<!--
  What it does: A small rounded link with a short "New" chip and one line of text, for a release note or an announcement above a page headline.
  How to use it: props href, badge, tone; slots default; events none.
  Footprint: fluid, height 32px and one line (below sm up to two lines); as wide as its content and never wider than the container.
  Needs: none.
  Docs: https://element.ispa.tech/components/announcement-pill
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

defineOptions({ name: 'IAnnouncementPill' })

const props = defineProps({
  /** Where the pill goes. */
  href: { type: String, required: true },
  /** A short chip such as "New". */
  badge: { type: String, default: '' },
  /** `primary` (tinted brand colour) or `neutral`. */
  tone: { type: String, default: 'primary' },
})

// Literal class names so the Tailwind scanner finds them.
const TONES: Record<string, string> = {
  primary: 'border-primary/30 bg-primary-soft text-primary-ink',
  neutral: 'border-border bg-surface text-ink',
}
const CHIPS: Record<string, string> = {
  primary: 'bg-primary text-on-primary',
  neutral: 'bg-primary-soft text-primary-ink',
}
const tone = computed(() => (props.tone in TONES ? props.tone : 'primary'))

// The full text goes in `title` only while the text is cut.
const text = ref<HTMLElement | null>(null)
const full = ref('')
let observer: ResizeObserver | null = null
function measure() {
  const el = text.value
  full.value = el && (el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight) ? (el.textContent ?? '').trim() : ''
}
onMounted(() => {
  measure()
  if (typeof ResizeObserver === 'function' && text.value) {
    observer = new ResizeObserver(measure)
    observer.observe(text.value)
  }
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <a
    :href="href"
    :title="full || undefined"
    class="i-announcement-pill group relative inline-flex min-h-8 max-w-full items-center gap-2 overflow-hidden rounded-2xl border px-3 py-1 sm:h-8 sm:rounded-full sm:py-0 text-sm font-medium no-underline transition-colors duration-fast ease-standard focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none"
    :class="TONES[tone]"
  >
    <span v-if="badge" class="shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold" :class="CHIPS[tone]" data-part="badge">{{ badge }}</span>
    <span ref="text" class="min-w-0 max-sm:line-clamp-2 sm:truncate" data-part="text"><slot /></span>
    <svg class="size-4 shrink-0 transition-transform duration-fast ease-standard group-hover:translate-x-0.5 group-focus-visible:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5 rtl:group-focus-visible:-translate-x-0.5 motion-reduce:transition-none" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" data-part="arrow"><path fill-rule="evenodd" clip-rule="evenodd" d="M3 10a.75.75 0 01.75-.75h10.638L10.23 5.29a.75.75 0 111.04-1.08l5.5 5.25a.75.75 0 010 1.08l-5.5 5.25a.75.75 0 11-1.04-1.08l4.158-3.96H3.75A.75.75 0 013 10z" /></svg>
    <span class="pointer-events-none absolute inset-y-0 left-0 hidden w-1/3 bg-linear-to-r from-transparent via-white/40 to-transparent expressive:block expressive:animate-pill-sheen dark:via-white/15" aria-hidden="true" data-part="sheen" />
  </a>
</template>
