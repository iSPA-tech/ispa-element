<!--
  What it does: A block of code with a copy button, or several blocks as tabs (npm, pnpm, yarn) that keep the height of the tallest, so nothing below moves when the tab changes.
  How to use it: props code, items, language, group, copy, wrap; slots none; events none.
  Footprint: fluid, height header 40px (none without tabs, language or copy button), then the tallest panel plus 16px above and below; the same for every tab.
  Needs: copy-button.
  Docs: https://element.ispa.tech/components/code-block
-->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, type PropType } from 'vue'
import { chooseCodeTab, readCodeTab, rovingKeys, watchCodeTab } from '@ispa-tech/element-core'
import { useIspaConfig } from '../config'
import ICopyButton from './i-copy-button.vue'

defineOptions({ name: 'ICodeBlock' })

const props = defineProps({
  /** The code of a single block. */
  code: { type: String, default: '' },
  /** Tabs: a label and the code of each. Wins over `code`. */
  items: { type: Array as PropType<Array<{ label: string; code: string }>>, default: () => [] },
  /** A short label for the header, such as `bash`. */
  language: { type: String, default: '' },
  /** Blocks with the same group share the chosen tab on the page and in the browser. */
  group: { type: String, default: '' },
  /** Show the copy button. */
  copy: { type: Boolean, default: true },
  /** Break long lines instead of scrolling them sideways. */
  wrap: { type: Boolean, default: false },
})

const config = useIspaConfig()
// A shade at the right edge while there is more to scroll to: the cover scrolls with the code and hides it at the end.
const END_CUE =
  'bg-no-repeat bg-[linear-gradient(to_left,var(--color-surface-sunken)_50%,transparent),linear-gradient(to_left,color-mix(in_srgb,var(--color-ink)_14%,transparent),transparent)] bg-[length:2.5rem_100%,1rem_100%] bg-[position:right,right] [background-attachment:local,scroll]'
const uid = useId()
const self = {}
const chosen = ref(0)
const bar = ref<HTMLElement | null>(null)

const tabbed = computed(() => props.items.length > 0)
const panels = computed(() => (tabbed.value ? props.items : [{ label: '', code: props.code }]))
// Fewer items than before can leave the choice past the end.
const current = computed(() => Math.min(chosen.value, panels.value.length - 1))
const shown = computed(() => panels.value[current.value]?.code ?? '')
const header = computed(() => tabbed.value || props.language !== '' || props.copy)
const barName = computed(() => props.language || config.t('ispa.code-block.label', 'Code'))

// A panel that is not shown is also `inert`, so its code area is not a tab stop.
const lock = (index: number): Record<string, string> => (tabbed.value && index !== current.value ? { inert: '' } : {})

function follow(label: string) {
  const at = props.items.findIndex((item) => item.label === label)
  if (at >= 0) chosen.value = at
}

function choose(index: number, focus = false) {
  if (index !== chosen.value) {
    chosen.value = index
    if (props.group) chooseCodeTab(props.group, props.items[index]!.label, self)
  }
  if (focus) void nextTick(() => bar.value?.querySelectorAll<HTMLElement>('[role="tab"]')[index]?.focus())
}

function onKeydown(event: KeyboardEvent, index: number) {
  const next = rovingKeys(event, index, props.items.length)
  if (next === null) return
  event.preventDefault()
  choose(next, true)
}

let stop: (() => void) | null = null
onMounted(() => {
  if (!props.group || !tabbed.value) return
  // The server (and the first render) shows the first tab; the stored choice is applied after mount.
  const saved = readCodeTab(props.group)
  if (saved !== null) follow(saved)
  stop = watchCodeTab(props.group, follow, self)
})
onBeforeUnmount(() => stop?.())
</script>

<template>
  <div class="i-code-block overflow-hidden rounded-lg border border-border bg-surface-sunken text-sm">
    <div v-if="header" class="flex items-center gap-2 border-b border-border ps-1 pe-2" data-part="header">
      <div v-if="tabbed" ref="bar" role="tablist" aria-orientation="horizontal" :aria-label="barName" class="flex min-w-0 flex-1 overflow-x-auto" data-part="tablist">
        <button
          v-for="(item, index) in items"
          :id="`${uid}-${index}-tab`"
          :key="index"
          type="button"
          role="tab"
          class="relative inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap border-0 bg-transparent px-3 py-2.5 text-ink-muted transition-colors duration-fast ease-standard after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-transparent hover:text-ink aria-selected:text-primary-ink aria-selected:after:bg-primary motion-reduce:transition-none"
          :aria-selected="index === current ? 'true' : 'false'"
          :aria-controls="`${uid}-${index}-panel`"
          :tabindex="index === current ? 0 : -1"
          data-part="tab"
          @click="choose(index)"
          @keydown="onKeydown($event, index)"
        >{{ item.label }}</button>
      </div>
      <span v-else-if="language" class="min-w-0 flex-1 truncate ps-3 pe-1 py-2.5 text-xs font-medium text-ink-muted" data-part="language">{{ language }}</span>
      <span v-else class="flex-1" />
      <ICopyButton v-if="copy" variant="ghost" size="xs" :value="shown" class="shrink-0" />
    </div>
    <div class="grid" data-part="panels">
      <div
        v-for="(panel, index) in panels"
        :id="tabbed ? `${uid}-${index}-panel` : undefined"
        :key="index"
        class="min-w-0 [grid-area:1/1]"
        :class="tabbed && index !== current ? 'invisible' : null"
        :role="tabbed ? 'tabpanel' : undefined"
        :aria-labelledby="tabbed ? `${uid}-${index}-tab` : undefined"
        :aria-hidden="tabbed && index !== current ? 'true' : undefined"
        v-bind="lock(index)"
        data-part="panel"
      >
        <pre
          class="m-0 p-4 font-mono text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
          :class="wrap ? 'whitespace-pre-wrap break-words' : ['overflow-x-auto whitespace-pre', END_CUE]"
          tabindex="0"
        ><code data-part="code"><slot :name="`panel-${index}`">{{ panel.code }}</slot></code></pre>
      </div>
    </div>
  </div>
</template>
