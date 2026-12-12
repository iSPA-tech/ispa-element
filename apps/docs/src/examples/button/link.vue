<template>
  <div class="space-y-4 p-6">
    <p class="text-sm text-ink-muted">
      With <code>to</code> the button renders a link. This page has no router, so it falls back to a plain anchor.
    </p>
    <div class="flex flex-wrap items-center gap-2">
      <i-button to="/?example=button/variants">Link from "to"</i-button>
      <i-button as="a" href="/?example=button/loading" variant="primary">Anchor with href</i-button>
      <i-button as="a" href="/?example=button/variants" variant="ghost">
        <template #left><i-icon icon="home" :size="16" aria-hidden="true" /></template>
        Ghost link
      </i-button>
      <i-button as="a" href="/?example=button/variants" disabled>Disabled link</i-button>
    </div>
  </div>
</template>
