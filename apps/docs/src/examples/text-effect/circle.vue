<template>
  <div class="mx-auto flex max-w-3xl flex-wrap items-center gap-8 p-6 text-primary-ink">
    <div data-testid="badge">
      <i-text-effect effect="circle" text="Open every day" class="text-sm font-semibold uppercase" />
    </div>
    <div data-testid="seal">
      <i-text-effect effect="circle" text="Free delivery on every order you place this week" :size="160" speed="normal" class="text-ink" />
    </div>
    <div data-testid="still">
      <i-text-effect effect="circle" text="New" :size="96" speed="none" class="font-semibold" />
    </div>
  </div>
</template>
