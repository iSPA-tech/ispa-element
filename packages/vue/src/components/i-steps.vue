<!--
  What it does: Row of numbered steps that shows how far a person is in a process, with the finished, current and coming steps told apart.
  How to use it: props current, items, size, status; slots none; events none.
  Footprint: fluid, height 32px for the icons, 24px small.
  Needs: none.
  Docs: https://element.ispa.io/components/steps
-->
<script setup lang="ts">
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
const small = computed(() => props.size === 'small')
const statusOf = (item: Step, index: number) => item.status ?? (index < props.current ? 'finish' : index === props.current ? props.status : 'wait')

// Literal class names so the Tailwind scanner finds them.
const ICON: Record<string, string> = {
  wait: 'bg-surface text-ink-faint inset-ring-border-strong',
  process: 'bg-primary text-on-primary inset-ring-primary',
  finish: 'bg-surface text-primary-ink inset-ring-primary',
  error: 'bg-surface text-danger-ink inset-ring-danger',
}
const TITLE: Record<string, string> = { wait: 'text-ink-muted', process: 'text-ink font-semibold', finish: 'text-ink', error: 'text-danger-ink' }
const announce = (status: string) => (status === 'finish' ? config.t('ispa.steps.finish', 'Completed') : status === 'error' ? config.t('ispa.steps.error', 'Error') : '')
</script>

<template>
  <!-- Under 28rem the steps stack: the connector runs down from the icon instead of across. -->
  <div class="i-steps @container">
    <ol role="list" class="m-0 flex list-none p-0 @max-[28rem]:flex-col">
      <li
        v-for="(item, i) in items"
        :key="i"
        class="group/step relative flex min-w-0 flex-1 flex-col last:flex-none"
        :data-status="statusOf(item, i)"
        :aria-current="statusOf(item, i) === 'process' || (i === current && statusOf(item, i) === 'error') ? 'step' : undefined"
      >
        <div class="flex items-center gap-2">
          <span
            class="flex shrink-0 items-center justify-center rounded-full font-semibold inset-ring-1 tabular-nums"
            :class="[small ? 'size-6 text-xs' : 'size-8 text-sm', ICON[statusOf(item, i)] ?? ICON.wait]"
            data-part="icon"
          >
            <svg v-if="statusOf(item, i) === 'finish'" class="size-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10.5l4 4 8-9" /></svg>
            <svg v-else-if="statusOf(item, i) === 'error'" class="size-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" /></svg>
            <template v-else>{{ i + 1 }}</template>
          </span>
          <span class="min-w-0 text-sm @max-[28rem]:flex-1" :class="TITLE[statusOf(item, i)] ?? TITLE.wait" data-part="title-row">
            <span v-if="announce(statusOf(item, i))" class="sr-only">{{ announce(statusOf(item, i)) }}</span>
            <span data-part="title">{{ item.title }}</span>
            <span v-if="item.subTitle" class="ml-2 text-xs font-normal text-ink-faint" data-part="subtitle">{{ item.subTitle }}</span>
          </span>
          <span
            class="mx-2 h-px min-w-6 flex-1 group-last/step:hidden @max-[28rem]:hidden"
            :class="statusOf(item, i) === 'finish' ? 'bg-primary' : 'bg-border'"
            aria-hidden="true"
            data-part="connector"
          />
        </div>
        <!-- Stacked: the body is the connector down to the next icon, and holds the description. -->
        <div
          class="text-xs text-ink-muted @min-[28rem]:empty:hidden @max-[28rem]:ml-[calc(var(--spacing)*4-0.5px)] @max-[28rem]:block @max-[28rem]:min-h-4 @max-[28rem]:border-l @max-[28rem]:pb-3 @max-[28rem]:pl-6 group-last/step:@max-[28rem]:border-transparent"
          :class="[small ? 'ml-8' : 'ml-10', statusOf(item, i) === 'finish' ? '@max-[28rem]:border-primary' : '@max-[28rem]:border-border']"
          data-part="description"
        >{{ item.description }}</div>
      </li>
    </ol>
  </div>
</template>
