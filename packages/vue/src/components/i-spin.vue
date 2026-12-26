<!--
  What it does: Loading ring, alone or over a block of content that is being loaded.
  How to use it: props spinning, tip, size, indicator; slots default, indicator; events none.
  Footprint: fluid.
  Needs: none.
  Docs: https://element.ispa.tech/components/spin
-->
<script setup lang="ts">
import { computed, nextTick, ref, watch, type FunctionalComponent, type PropType, type VNode } from 'vue'
import { recipeClasses, spinRecipe } from '@ispa-tech/element-core'
import { useIspaConfig } from '../config'

defineOptions({ name: 'ISpin' })

const props = defineProps({
  spinning: { type: Boolean, default: true },
  /** Text under the ring. */
  tip: { type: String, default: '' },
  size: { type: String, default: 'default' },
  /** A VNode that replaces the ring. The `indicator` slot does the same. */
  indicator: { type: Object as PropType<VNode>, default: undefined },
})

const config = useIspaConfig()

const classes = (layout: 'alone' | 'around') => computed(() => recipeClasses(spinRecipe, { size: props.size, layout, spinning: props.spinning }))
const alone = classes('alone')
const around = classes('around')

// Around content, the content stays in place, dimmed and out of reach (inert), with the ring over its centre.
// `inert` is bound as true-or-absent: Vue would write inert="false" for false, and the attribute's presence alone
// makes the content inert.
const content = ref<HTMLElement | null>(null)
// Inert content loses the focus: remember what had it and give it back, unless the person has moved on.
let hadFocus: HTMLElement | null = null
watch(
  () => props.spinning,
  async (on) => {
    const active = document.activeElement
    if (on) {
      hadFocus = active instanceof HTMLElement && content.value?.contains(active) ? active : null
      return
    }
    const back = hadFocus
    hadFocus = null
    await nextTick()
    if (back?.isConnected && (!document.activeElement || document.activeElement === document.body)) back.focus({ preventScroll: true })
  },
)

const Custom: FunctionalComponent<{ node: VNode }> = (p) => p.node
Custom.props = ['node']
</script>

<template>
  <div v-if="$slots.default" class="i-spin" :class="around.root">
    <div
      ref="content"
      :class="around.parts.content || null"
      :inert="spinning ? true : undefined"
      :aria-busy="spinning ? 'true' : undefined"
      data-part="content"
    >
      <slot />
    </div>
    <div v-if="spinning" :class="around.parts.overlay" role="status" data-part="overlay">
      <div :class="tip ? around.parts.box : 'contents'">
        <slot name="indicator">
          <Custom v-if="indicator" :node="indicator" />
          <span v-else :class="around.parts.indicator" aria-hidden="true" data-part="indicator" />
        </slot>
        <span v-if="tip" :class="around.parts.tip" data-part="tip">{{ tip }}</span>
        <span v-else :class="around.parts.label">{{ config.t('ispa.spin.loading', 'Loading') }}</span>
      </div>
    </div>
  </div>
  <span v-else-if="spinning" class="i-spin" :class="alone.root" role="status">
    <slot name="indicator">
      <Custom v-if="indicator" :node="indicator" />
      <span v-else :class="alone.parts.indicator" aria-hidden="true" data-part="indicator" />
    </slot>
    <span v-if="tip" :class="alone.parts.tip" data-part="tip">{{ tip }}</span>
    <span v-else :class="alone.parts.label">{{ config.t('ispa.spin.loading', 'Loading') }}</span>
  </span>
</template>
