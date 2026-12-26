<!--
  What it does: A block of text cut to a number of lines, with a button that shows the rest and takes it back.
  How to use it: props lines, moreLabel, lessLabel; slots default; events none.
  Footprint: fluid, height the chosen number of lines, plus one row for the button until the text is measured.
  Needs: none.
  Docs: https://element.ispa.tech/components/read-more
-->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { readMoreRecipe, recipeClasses, watchClamp } from '@ispa-tech/element-core'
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

const classes = computed(() => recipeClasses(readMoreRecipe, { state: expanded.value ? 'expanded' : 'collapsed' }))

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

// A link below the cut must not take the focus out of sight: open the text when the focus goes there.
function reveal(event: FocusEvent) {
  const box = body.value
  if (!box || expanded.value || !clamped.value) return
  // The browser may have scrolled the hidden box to the link already.
  if (box.scrollTop > 0 || (event.target as HTMLElement).getBoundingClientRect().bottom > box.getBoundingClientRect().bottom + 1) {
    box.scrollTop = 0
    expanded.value = true
  }
}
</script>

<template>
  <div class="i-read-more" :data-state="expanded ? 'expanded' : 'collapsed'">
    <div
      :id="id"
      ref="body"
      :class="classes.parts.body"
      :style="{ '--lines': String(lines) }"
      data-part="body"
      @focusin="reveal"
    ><slot /></div>
    <div :class="classes.parts.row" :data-measured="measured" data-part="row">
      <button
        v-if="showButton"
        type="button"
        :class="classes.parts.toggle"
        :aria-expanded="expanded"
        :aria-controls="id"
        data-part="toggle"
        @click="expanded = !expanded"
      >{{ label }}</button>
    </div>
  </div>
</template>
