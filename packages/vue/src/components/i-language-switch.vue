<!--
  What it does: The languages of a site as links, each in its own name, in a row or behind one button.
  How to use it: props items, look, label; slots none; events none.
  Footprint: fluid, height one row of 32px; the menu panel floats and adds nothing to the page height.
  Needs: dropdown.
  Docs: https://element.ispa.tech/components/language-switch
-->
<script setup lang="ts">
import { computed, useTemplateRef, type PropType } from 'vue'
import { rovingKeys, safeHref } from '@ispa-tech/element-core'
import { useIspaConfig } from '../config'
import { MENU_ROOT } from '../overlays-menu'
import IDropdown from './i-dropdown.vue'

defineOptions({ name: 'ILanguageSwitch' })

type LanguageItem = { code: string; label: string; href: string; current?: boolean }

const props = defineProps({
  /** The languages: the code, the language's own name, the same page in that language, and whether it is the current one. */
  items: { type: Array as PropType<LanguageItem[]>, default: () => [] },
  /** `list` (a row of links) or `menu` (one button that opens the links). */
  look: { type: String, default: 'list', validator: (value: string) => ['list', 'menu'].includes(value) },
  /** The name of the navigation. Falls back to the string `ispa.language-switch.label`. */
  label: { type: String, default: '' },
})

const config = useIspaConfig()
const panel = useTemplateRef<HTMLElement>('panel')
const name = computed(() => props.label || config.t('ispa.language-switch.label', 'Language'))
const current = computed(() => props.items.find((item) => item.current))
// The name holds the visible code, so voice control and the accessibility check find it.
const buttonName = computed(() => (current.value ? `${current.value.code.toUpperCase()}, ${name.value}: ${current.value.label}` : name.value))

// Literal class names so the Tailwind scanner finds them.
const linkClass = 'inline-flex min-h-8 items-center rounded-md px-2 text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'
const itemClass = 'flex min-h-8 items-center gap-2 rounded px-3 py-[5px] text-sm leading-[22px] text-ink hover:bg-surface-hover focus:bg-surface-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus aria-[current=true]:bg-primary-soft aria-[current=true]:font-semibold aria-[current=true]:text-primary-ink'

function onKeydown(event: KeyboardEvent) {
  if (event.altKey || event.ctrlKey || event.metaKey) return
  const list = [...(panel.value?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])]
  const next = rovingKeys(event, list.indexOf(event.target as HTMLElement), list.length)
  if (next === null) return
  event.preventDefault()
  list[next]?.focus()
}
</script>

<template>
  <nav class="i-language-switch" :aria-label="name" :data-look="look === 'menu' ? 'menu' : 'list'">
    <ul v-if="look !== 'menu'" class="flex flex-wrap items-center text-sm">
      <li v-for="item in items" :key="item.code" class="flex items-center not-first:before:mx-1 not-first:before:h-4 not-first:before:w-px not-first:before:bg-border-strong">
        <span v-if="item.current" class="inline-flex min-h-8 items-center px-2 font-bold text-ink" aria-current="true" :lang="item.code">{{ item.label }}</span>
        <a v-else :href="safeHref(item.href)" :hreflang="item.code" :lang="item.code" :class="linkClass">{{ item.label }}</a>
      </li>
    </ul>
    <IDropdown v-else :trigger="['click']" placement="bottomRight">
      <button
        type="button"
        class="inline-flex min-h-8 items-center gap-1.5 rounded-md bg-surface px-2.5 text-sm font-medium text-ink inset-ring inset-ring-border-strong hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        data-part="trigger"
        :aria-label="buttonName"
      >
        <svg class="size-4 shrink-0 text-ink-muted" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM4.332 8.027a6.012 6.012 0 011.912-2.706C6.512 5.73 6.974 6 7.5 6A1.5 1.5 0 019 7.5V8a2 2 0 004 0 2 2 0 011.523-1.943A5.977 5.977 0 0116 10c0 .34-.028.675-.083 1H15a2 2 0 00-2 2v2.197A5.973 5.973 0 0110 16v-2a2 2 0 00-2-2 2 2 0 01-2-2 2 2 0 00-1.668-1.973z" clip-rule="evenodd" /></svg>
        <span aria-hidden="true">{{ current ? current.code.toUpperCase() : '' }}</span>
        <svg class="size-4 shrink-0 text-ink-muted" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M5.22 8.22a.75.75 0 011.06 0L10 11.94l3.72-3.72a.75.75 0 111.06 1.06l-4.25 4.25a.75.75 0 01-1.06 0L5.22 9.28a.75.75 0 010-1.06z" clip-rule="evenodd" /></svg>
      </button>
      <template #overlay>
        <ul ref="panel" role="menu" aria-orientation="vertical" :class="MENU_ROOT.dropdown" @keydown="onKeydown">
          <li v-for="item in items" :key="item.code" role="none">
            <span v-if="item.current" role="menuitem" tabindex="-1" aria-current="true" :lang="item.code" :class="itemClass">{{ item.label }}</span>
            <a v-else role="menuitem" tabindex="-1" :href="safeHref(item.href)" :hreflang="item.code" :lang="item.code" :class="itemClass">{{ item.label }}</a>
          </li>
        </ul>
      </template>
    </IDropdown>
  </nav>
</template>
