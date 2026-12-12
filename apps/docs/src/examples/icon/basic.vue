<script setup lang="ts">
// A raw path for a 24 by 24 view box; `path` wins over `icon`.
const square = 'M4 4h16v16H4z'
</script>

<template>
  <div class="space-y-4 p-6">
    <p class="flex flex-wrap items-center gap-3">
      <i-icon icon="home" aria-hidden="true" />
      <i-icon icon="account-group" aria-hidden="true" />
      <i-icon icon="cog" aria-hidden="true" />
      <span class="text-sm text-ink-muted">Names from the registry, 24px by default</span>
    </p>
    <p class="flex flex-wrap items-center gap-3">
      <i-icon icon="check" :size="16" aria-hidden="true" />
      <i-icon icon="check" :size="32" aria-hidden="true" />
      <i-icon icon="check" size="3rem" aria-hidden="true" />
      <span class="text-sm text-ink-muted">Sizes 16, 32 and 3rem</span>
    </p>
    <p class="flex flex-wrap items-center gap-3 text-primary-ink">
      <i-icon icon="home" aria-hidden="true" />
      <i-icon :path="square" aria-hidden="true" />
      <span class="text-sm">Takes the text colour; the second icon is a raw path</span>
    </p>
    <p class="flex flex-wrap items-center gap-3">
      <i-icon aria-hidden="true" />
      <span class="text-sm text-ink-muted">No name given: the fallback icon</span>
    </p>
  </div>
</template>
