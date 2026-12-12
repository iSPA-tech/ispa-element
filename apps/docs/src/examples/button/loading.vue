<template>
  <div class="space-y-4 p-6">
    <p class="text-sm text-ink-muted">
      A loading button is disabled and busy. The spinner takes the place of the icon slot.
    </p>
    <div class="flex flex-wrap items-center gap-2">
      <i-button loading>Saving</i-button>
      <i-button variant="primary" loading>
        <template #icon><i-icon icon="check" :size="16" aria-hidden="true" /></template>
        Saving
      </i-button>
      <i-button variant="danger" size="md" loading>Deleting</i-button>
      <i-button variant="primary" size="lg" loading>Publishing</i-button>
    </div>
    <div class="flex flex-wrap items-center gap-2">
      <i-button>Idle, for comparison</i-button>
      <i-button variant="primary">
        <template #icon><i-icon icon="check" :size="16" aria-hidden="true" /></template>
        Save
      </i-button>
    </div>
  </div>
</template>
