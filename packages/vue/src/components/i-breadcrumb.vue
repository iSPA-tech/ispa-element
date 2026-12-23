<!--
  What it does: Trail of links from the home page to the current page, with the optional BreadcrumbList structured data for search engines.
  How to use it: props items, separator, jsonLd, baseUrl, label; slots none; events none.
  Footprint: fluid, height 20px a line; wraps to more lines on a narrow screen, never scrolls sideways.
  Needs: none.
  Docs: https://element.ispa.io/components/breadcrumb
-->
<script setup lang="ts">
import { safeHref } from '@ispa-tech/element-core'
import { computed } from 'vue'
import { useIspaConfig } from '../config'
import { useRouterLink } from '../composables/router-link'

defineOptions({ name: 'IBreadcrumb' })

type Crumb = { label: string; href?: string; to?: string }

const props = defineProps({
  /** The trail from the home page down to the current page. */
  items: { type: Array as () => Crumb[], default: () => [] },
  /** `chevron` or `slash`. */
  separator: { type: String, default: 'chevron' },
  /** Also write the BreadcrumbList structured data. */
  jsonLd: { type: Boolean, default: false },
  /** Absolute origin put in front of a relative `href` in the structured data. */
  baseUrl: { type: String, default: '' },
  /** Accessible name of the navigation. Falls back to the string `ispa.breadcrumb.label`. */
  label: { type: String, default: '' },
})

const config = useIspaConfig()
const routerLink = useRouterLink()
const name = computed(() => props.label || config.t('ispa.breadcrumb.label', 'Breadcrumb'))
const isLast = (index: number) => index === props.items.length - 1
const target = (crumb: Crumb) => safeHref(crumb.href ?? crumb.to)
const isText = (crumb: Crumb, index: number) => isLast(index) || !target(crumb)
// An address with its own origin is complete already.
const absolute = (href: string) => (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(href) ? href : props.baseUrl + href)

// `<` is escaped so no label can close the script element.
const json = computed(() => {
  const list = props.items.map((crumb, index) => {
    const entry: Record<string, unknown> = { '@type': 'ListItem', position: index + 1, name: crumb.label }
    const href = target(crumb)
    if (href) entry.item = absolute(href)
    return entry
  })
  return JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: list }).replace(/</g, '\\u003c')
})
</script>

<template>
  <nav class="i-breadcrumb text-sm text-ink-muted" :aria-label="name">
    <ol class="flex flex-wrap items-center gap-x-2 gap-y-1">
      <li v-for="(crumb, index) in items" :key="index" class="flex min-w-0 items-center gap-x-2">
        <span v-if="isText(crumb, index)" class="max-w-[16rem] truncate font-medium text-ink" :aria-current="isLast(index) ? 'page' : undefined" :title="crumb.label">{{ crumb.label }}</span>
        <component :is="crumb.to && routerLink ? routerLink : 'a'" v-else v-bind="crumb.to && routerLink ? { to: crumb.to } : { href: target(crumb) }" class="max-w-[16rem] truncate rounded-sm hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus" :title="crumb.label">{{ crumb.label }}</component>
        <span v-if="index < items.length - 1" class="shrink-0 text-ink-faint" data-part="separator" aria-hidden="true">
          <template v-if="separator === 'slash'">/</template>
          <svg v-else class="size-4" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" clip-rule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" /></svg>
        </span>
      </li>
    </ol>
    <component :is="'script'" v-if="jsonLd" type="application/ld+json" v-html="json" />
  </nav>
</template>
