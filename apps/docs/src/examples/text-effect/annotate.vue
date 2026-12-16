<template>
  <div class="mx-auto grid max-w-3xl gap-10 p-6">
    <!-- On screen at load: drawn at once. -->
    <p class="text-2xl" data-testid="first">
      Ship the <i-text-effect effect="annotate" mark="underline" text="important part" /> first.
    </p>
    <div class="h-[110vh] rounded-lg bg-surface-sunken p-4 text-sm text-ink-muted">Scroll down: the marks below draw in when they arrive.</div>
    <p class="text-2xl leading-loose" data-testid="marks">
      Marks: <i-text-effect effect="annotate" mark="underline" text="underline" />{{ ' ' }}
      <i-text-effect effect="annotate" mark="circle" color="danger" text="circle" />{{ ' ' }}
      <i-text-effect effect="annotate" mark="box" color="warning" text="box" />{{ ' ' }}
      <i-text-effect effect="annotate" mark="highlight" text="highlight" />
    </p>
  </div>
</template>
