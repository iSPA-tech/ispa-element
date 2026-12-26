<!--
  What it does: Trail of links from the home page to the current page, with the optional BreadcrumbList structured data for search engines.
  How to use it: props items, separator, jsonLd, baseUrl, label; slots none; events none.
  Footprint: fluid, height 20px a line; wraps to more lines on a narrow screen, never scrolls sideways.
  Needs: none.
  Docs: https://element.ispa.tech/components/breadcrumb
-->
<script setup lang="ts">
import { breadcrumbRecipe, recipeClasses, safeHref } from '@ispa-tech/element-core'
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

const classes = recipeClasses(breadcrumbRecipe)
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
  <nav class="i-breadcrumb" :class="classes.root" :aria-label="name">
    <ol :class="classes.parts.list">
      <li v-for="(crumb, index) in items" :key="index" :class="classes.parts.item">
        <span v-if="index > 0" :class="classes.parts.separator" data-part="separator" aria-hidden="true">
          <template v-if="separator === 'slash'">/</template>
          <svg v-else :class="classes.parts.chevron" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" clip-rule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" /></svg>
        </span>
        <span v-if="isText(crumb, index)" :class="classes.parts.current" :aria-current="isLast(index) ? 'page' : undefined" :title="crumb.label">{{ crumb.label }}</span>
        <component :is="crumb.to && routerLink ? routerLink : 'a'" v-if="!isText(crumb, index)" v-bind="crumb.to && routerLink ? { to: crumb.to } : { href: target(crumb) }" :class="classes.parts.link" :title="crumb.label">{{ crumb.label }}</component>
      </li>
    </ol>
    <component :is="'script'" v-if="jsonLd" type="application/ld+json" v-html="json" />
  </nav>
</template>
