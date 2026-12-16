<!--
  What it does: A block of text cut to a number of lines, with a button that shows the rest and takes it back.
  How to use it: props lines, moreLabel, lessLabel; slots default; events none.
  Footprint: fluid, height the chosen number of lines, plus one row for the button until the text is measured.
  Needs: none.
  Docs: https://element.ispa.io/components/read-more
-->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { watchClamp } from '@ispa-tech/element-core'
import { useIspaConfig } from '../config'

defineOptions({ name: 'IReadMore' })

const props = defineProps({
  /** How many lines show while collapsed. */
  lines: { type: Number, default: 3 },
  /** Button text while collapsed. Falls back to the string `ispa.read-more.more`. */
  moreLabel: { type: String, default: '' },
  /** Button text while expanded. Falls back to `ispa.read-more.less`. */
  lessLabel: { type: String, default: '' },
})

const config = useIspaConfig()
const id = useId()
const body = ref<HTMLElement | null>(null)
const expanded = ref(false)
const clamped = ref(false)
const measured = ref(false)
let watcher: { check: () => void; stop: () => void } | null = null

const label = computed(() =>
  expanded.value ? props.lessLabel || config.t('ispa.read-more.less', 'Show less') : props.moreLabel || config.t('ispa.read-more.more', 'Read more'),
)
// Once opened the text fits its box, so the button stays until the visitor closes it.
const showButton = computed(() => expanded.value || clamped.value)

onMounted(() => {
  if (!body.value) return
  watcher = watchClamp(body.value, (now) => {
    // While open the clamp is off and nothing is cut: ignore that reading.
    if (!expanded.value) clamped.value = now
  })
  measured.value = true
})
// With the clamp put back, measure again: a resize while open may have made the text fit.
watch(expanded, async (open) => {
  if (open) return
  await nextTick()
  watcher?.check()
})
watch(() => props.lines, async () => {
  await nextTick()
  watcher?.check()
})
onBeforeUnmount(() => watcher?.stop())
</script>

<template>
  <div class="i-read-more" :data-state="expanded ? 'expanded' : 'collapsed'">
    <div
      :id="id"
      ref="body"
      class="overflow-hidden"
      :class="expanded ? 'line-clamp-none' : 'line-clamp-[var(--lines)]'"
      :style="{ '--lines': String(lines) }"
      data-part="body"
    ><slot /></div>
    <div class="data-[measured=false]:min-h-9" :data-measured="measured" data-part="row">
      <button
        v-if="showButton"
        type="button"
        class="-ms-1 inline-flex min-h-9 items-center rounded px-1 text-sm font-medium text-primary-ink underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        :aria-expanded="expanded"
        :aria-controls="id"
        data-part="toggle"
        @click="expanded = !expanded"
      >{{ label }}</button>
    </div>
  </div>
</template>
