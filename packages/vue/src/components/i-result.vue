<!--
  What it does: Outcome of an action or a page state, with an icon, a title, a line of explanation and actions.
  How to use it: props status, title, subTitle; slots default, icon, title, subTitle, extra; events none.
  Footprint: fluid.
  Needs: none.
  Docs: https://element.ispa.io/components/result
-->
<script setup lang="ts">
import { computed } from 'vue'
import { STATUS_ICONS } from '../icons'

defineOptions({ name: 'IResult' })

const props = defineProps({
  status: { type: String, default: 'info' },
  /** The outcome. The `title` slot overrides it. */
  title: { type: String, default: '' },
  /** One line of explanation. The `subTitle` slot overrides it. */
  subTitle: { type: String, default: '' },
})

// Status to the icon and its colour. Literal class names so the Tailwind scanner finds them. The HTTP codes have
// no illustration: 404 and 403 read as a warning, 500 as an error.
const KINDS: Record<string, { icon: string; tone: string }> = {
  success: { icon: 'success', tone: 'text-success' },
  error: { icon: 'danger', tone: 'text-danger' },
  '500': { icon: 'danger', tone: 'text-danger' },
  warning: { icon: 'warning', tone: 'text-warning' },
  '404': { icon: 'warning', tone: 'text-warning' },
  '403': { icon: 'warning', tone: 'text-warning' },
  info: { icon: 'info', tone: 'text-info' },
}
const kind = computed(() => KINDS[props.status] ?? KINDS.info!)
</script>

<template>
  <div class="i-result flex flex-col items-center px-6 py-10 text-center">
    <div class="mb-4" :class="kind.tone" data-part="icon">
      <slot name="icon">
        <svg class="size-16" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path fill-rule="evenodd" clip-rule="evenodd" :d="STATUS_ICONS[kind.icon]" />
        </svg>
      </slot>
    </div>
    <h2 v-if="title || $slots.title" class="m-0 text-2xl font-semibold text-ink" data-part="title"><slot name="title">{{ title }}</slot></h2>
    <p v-if="subTitle || $slots.subTitle" class="mt-2 max-w-prose text-sm text-ink-muted" data-part="subtitle"><slot name="subTitle">{{ subTitle }}</slot></p>
    <div v-if="$slots.extra" class="mt-6 flex flex-wrap justify-center gap-2" data-part="extra"><slot name="extra" /></div>
    <!-- The ring keeps an edge where the sunken surface equals the page background (dark theme). -->
    <div v-if="$slots.default" class="mt-6 w-full max-w-2xl rounded-lg bg-surface-sunken p-4 text-left text-sm text-ink inset-ring inset-ring-border" data-part="content"><slot /></div>
  </div>
</template>
