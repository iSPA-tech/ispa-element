<template>
  <div class="max-w-xl p-6">
    <p class="text-sm text-ink-muted">A plain line between two blocks.</p>
    <i-divider />
    <p class="text-sm text-ink-muted">Text in the middle.</p>
    <i-divider>Or</i-divider>
    <p class="text-sm text-ink-muted">Text at the left, and a dashed line.</p>
    <i-divider orientation="left">Advanced settings</i-divider>
    <i-divider orientation="right" dashed>End of list</i-divider>
    <p class="text-sm">
      <a class="text-primary-ink underline" href="/?example=tag/basic">Edit</a>
      <i-divider type="vertical" />
      <a class="text-primary-ink underline" href="/?example=tag/basic">Duplicate</a>
      <i-divider type="vertical" />
      <a class="text-primary-ink underline" href="/?example=tag/basic">Archive</a>
    </p>
  </div>
</template>
