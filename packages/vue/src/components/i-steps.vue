<!--
  What it does: Row of numbered steps that shows how far a person is in a process, with the finished, current and coming steps told apart.
  How to use it: props current, items, size, status; slots none; events none.
  Footprint: fluid, height 32px for the icons, 24px small.
  Needs: none.
  Docs: https://element.ispa.tech/components/steps
-->
<script setup lang="ts">
import { recipeClasses, stepRecipe, stepsRecipe } from '@ispa-tech/element-core'
import { computed, type PropType } from 'vue'
import { useIspaConfig } from '../config'

defineOptions({ name: 'ISteps' })

type Step = { title?: string; subTitle?: string; description?: string; status?: string }

const props = defineProps({
  items: { type: Array as PropType<Step[]>, default: () => [] },
  /** The zero based step being worked on. */
  current: { type: Number, default: 0 },
  size: { type: String, default: 'default' },
  /** The status of the current step. */
  status: { type: String, default: 'process' },
})

const config = useIspaConfig()
const statusOf = (item: Step, index: number) => item.status ?? (index < props.current ? 'finish' : index === props.current ? props.status : 'wait')

const list = recipeClasses(stepsRecipe)
const steps = computed(() =>
  props.items.map((item, index) => {
    const status = statusOf(item, index)
    return { item, status, classes: recipeClasses(stepRecipe, { status, size: props.size, under: props.items.length >= 4 }) }
  }),
)
const announce = (status: string) => (status === 'finish' ? config.t('ispa.steps.finish', 'Completed') : status === 'error' ? config.t('ispa.steps.error', 'Error') : '')
</script>

<template>
  <!-- `group/step` is for the last step: its connector and its line are not drawn. -->
  <div class="i-steps" :class="list.root">
    <ol role="list" :class="list.parts.list">
      <li
        v-for="({ item, status: state, classes }, i) in steps"
        :key="i"
        class="group/step"
        :class="classes.root"
        :data-status="state"
        :aria-current="state === 'process' || (i === current && state === 'error') ? 'step' : undefined"
      >
        <div :class="classes.parts.head">
          <span :class="classes.parts.icon" data-part="icon">
            <svg v-if="state === 'finish'" :class="classes.parts.mark" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10.5l4 4 8-9" /></svg>
            <svg v-else-if="state === 'error'" :class="classes.parts.mark" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" /></svg>
            <template v-else>{{ i + 1 }}</template>
          </span>
          <span :class="classes.parts.title" data-part="title-row">
            <span v-if="announce(state)" :class="classes.parts.status">{{ announce(state) }}</span>
            <span data-part="title">{{ item.title }}</span>
            <span v-if="item.subTitle" :class="classes.parts.subtitle" data-part="subtitle">{{ item.subTitle }}</span>
          </span>
          <span :class="classes.parts.connector" aria-hidden="true" data-part="connector" />
        </div>
        <div :class="classes.parts.description" data-part="description">{{ item.description }}</div>
      </li>
    </ol>
  </div>
</template>
