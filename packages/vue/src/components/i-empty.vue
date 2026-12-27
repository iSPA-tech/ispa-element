<!--
  What it does: Placeholder for a list or panel with nothing in it, with an icon, a title, a short explanation and one action.
  How to use it: props icon, title, description, simple; slots action; events none.
  Footprint: fluid, height 130px with a title only: 100px image area, 8px gap and a 22px title, no vertical padding; simple 70px with a 40px image area, as the empty of a table.
  Needs: icon.
  Docs: https://element.ispa.tech/components/empty
-->
<script setup lang="ts">
import { emptyRecipe, recipeClasses } from '@ispa-tech/element-core'
import { computed } from 'vue'
import { useIspaConfig } from '../config'
import IIcon from './i-icon.vue'

defineOptions({ name: 'IEmpty' })

const props = defineProps({
  /** Name from the icon registry. The default needs no registration: an inbox is built in. */
  icon: { type: String, default: 'inbox-outline' },
  /** What is missing. Falls back to the string `ispa.empty.title`. */
  title: { type: String, default: '' },
  /** One sentence on why it is empty or what to do next. */
  description: { type: String, default: '' },
  /** The small look of a table or a select: a 40px image area, 70px high with a title only. */
  simple: { type: Boolean, default: false },
})

const DEFAULT_ICON = 'inbox-outline'
const INBOX =
  'M19 3H5A2 2 0 0 0 3 5V19A2 2 0 0 0 5 21H19A2 2 0 0 0 21 19V5A2 2 0 0 0 19 3M5 19V17H8.13A4.13 4.13 0 0 0 9.4 19M19 19H14.6A4.13 4.13 0 0 0 15.87 17H19M19 15H14V16A2 2 0 0 1 10 16V15H5V5H19Z'

const config = useIspaConfig()
// The default icon is drawn from here when the application has not registered one under its name, so an empty state is never
// without its picture. A registered `inbox-outline` and every other name go through the registry as before.
const builtIn = computed(() => (props.icon === DEFAULT_ICON && !Object.hasOwn(config.icons, DEFAULT_ICON) ? INBOX : undefined))
const classes = computed(() => recipeClasses(emptyRecipe, { look: props.simple ? 'simple' : 'default' }))
</script>

<template>
  <div class="i-empty" :class="classes.root">
    <div :class="classes.parts.image" data-part="image">
      <span :class="classes.parts.circle">
        <IIcon :icon="icon" :path="builtIn" :size="simple ? 20 : 24" aria-hidden="true" />
      </span>
    </div>
    <p :class="classes.parts.title" data-part="title">{{ title || config.t('ispa.empty.title', 'Nothing here yet') }}</p>
    <p v-if="description" :class="classes.parts.description" data-part="description">{{ description }}</p>
    <div v-if="$slots.action" :class="classes.parts.action" data-part="action"><slot name="action" /></div>
  </div>
</template>
