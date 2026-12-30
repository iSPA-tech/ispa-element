<!--
  What it does: Outcome of an action or a page state, with an icon, a title, a line of explanation and actions.
  How to use it: props status, title, subTitle, headingLevel; slots default, icon, title, subTitle, extra; events none.
  Footprint: fluid.
  Needs: none.
  Docs: https://element.ispa.tech/components/result
-->
<script setup lang="ts">
import { recipeClasses, recipeValue, resultRecipe } from '@ispa-tech/element-core'
import { computed } from 'vue'
import { STATUS_ICONS } from '../icons'

defineOptions({ name: 'IResult' })

const props = defineProps({
  status: { type: String, default: 'info' },
  /** The outcome. The `title` slot overrides it. */
  title: { type: String, default: '' },
  /** One line of explanation. The `subTitle` slot overrides it. */
  subTitle: { type: String, default: '' },
  /** The level of the title's heading, 1 to 6. It does not change the look. Any other number is 2. */
  headingLevel: { type: Number, default: 2 },
})

// Status to the look it takes and to its icon. The HTTP codes have no illustration: 404 and 403 read as a
// warning, 500 as an error.
const CODES: Record<string, string> = { '500': 'error', '404': 'warning', '403': 'warning' }
const status = computed(() => recipeValue(resultRecipe, 'status', Object.hasOwn(CODES, props.status) ? CODES[props.status] : props.status))
const icon = computed(() => (status.value === 'error' ? 'danger' : status.value))
const heading = computed(() => `h${[1, 2, 3, 4, 5, 6].includes(props.headingLevel) ? props.headingLevel : 2}`)
const classes = computed(() => recipeClasses(resultRecipe, { status: status.value }))
</script>

<template>
  <div class="i-result" :class="classes.root">
    <div :class="classes.parts.icon" data-part="icon">
      <slot name="icon">
        <svg :class="classes.parts['icon-svg']" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path fill-rule="evenodd" clip-rule="evenodd" :d="STATUS_ICONS[icon as keyof typeof STATUS_ICONS]" />
        </svg>
      </slot>
    </div>
    <component :is="heading" v-if="title || $slots.title" :class="classes.parts.title" data-part="title"><slot name="title">{{ title }}</slot></component>
    <p v-if="subTitle || $slots.subTitle" :class="classes.parts.subtitle" data-part="subtitle"><slot name="subTitle">{{ subTitle }}</slot></p>
    <div v-if="$slots.extra" :class="classes.parts.extra" data-part="extra"><slot name="extra" /></div>
    <div v-if="$slots.default" :class="classes.parts.content" data-part="content"><slot /></div>
  </div>
</template>
