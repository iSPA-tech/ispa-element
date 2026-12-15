<template>
  <div class="mx-auto grid max-w-3xl gap-10 p-6">
    <!-- On screen at load: shown at once, never hidden (this is the LCP headline). -->
    <h1 class="text-3xl font-semibold tracking-tight">
      <i-text-effect effect="highlight" text="Build sites that feel alive" />
    </h1>
    <p class="text-lg">
      <i-text-effect effect="rotate" autoplay :interval="1800" text="We make {word} websites." :words="['fast', 'calm', 'friendly']" />
    </p>
    <div class="h-[110vh] rounded-lg bg-surface-sunken p-4 text-sm text-ink-muted">Scroll down: the headings below play when they arrive.</div>
    <h2 class="text-2xl font-semibold" data-testid="words">
      <i-text-effect effect="words" text="Every word rises into place, one after another" />
    </h2>
    <h2 class="text-2xl font-semibold" data-testid="mask">
      <i-text-effect effect="mask" text="A title that rises out of a mask&#10;on two lines" />
    </h2>
    <p class="text-lg">
      <i-text-effect effect="highlight" text="A band that sweeps in behind the key phrase" />
    </p>
  </div>
</template>
