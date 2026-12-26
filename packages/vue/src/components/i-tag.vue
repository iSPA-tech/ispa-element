<!--
  What it does: Small label for a category or a state, in a preset or a custom colour, with an optional close button.
  How to use it: props color, closable, bordered; slots default, icon; events close.
  Footprint: fixed, height 22px.
  Needs: none.
  Docs: https://element.ispa.tech/components/tag
-->
<script setup lang="ts">
import { recipeClasses, tagFill, tagRecipe } from '@ispa-tech/element-core'
import { computed, ref, useId } from 'vue'
import { useIspaConfig } from '../config'
import { CLOSE_ICON } from '../icons'

defineOptions({ name: 'ITag' })

const props = defineProps({
  /** A state name, a palette name, an opaque hex or rgb colour (`#1e3a8a`), or `none` for a class of your own. */
  color: { type: String, default: 'default' },
  /** End with a close button. */
  closable: { type: Boolean, default: false },
  bordered: { type: Boolean, default: true },
})

const emit = defineEmits(['close'])

const config = useIspaConfig()
const closeId = useId()
const labelId = useId()

const custom = computed(() => (Object.hasOwn(tagRecipe.variants.tone!, props.color) ? null : tagFill(props.color)))
const look = computed(() => recipeClasses(tagRecipe, { tone: custom.value ? false : props.color, borderless: !props.bordered }))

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
    class="i-tag"
    :class="look.root"
    :style="custom ?? undefined"
  >
    <slot name="icon" />
    <span :id="labelId" :class="look.parts.label" data-part="label"><slot /></span>
    <button
      v-if="closable"
      :id="closeId"
      type="button"
      :class="look.parts.close"
      :aria-label="config.t('ispa.tag.close', 'Close')"
      :aria-labelledby="`${closeId} ${labelId}`"
      data-part="close"
      @click="close"
    >
      <svg :class="look.parts['close-icon']" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path fill-rule="evenodd" clip-rule="evenodd" :d="CLOSE_ICON" />
      </svg>
    </button>
  </span>
</template>
