<div class="grid max-w-sm gap-8 p-6">
    <section class="grid gap-2" x-data="{ brand: '#81300e' }">
        <h3 class="m-0 text-sm font-semibold text-ink">Brand color</h3>
        <x-ispa::color-input value="#81300e" :presets="['#81300e', '#1d4ed8', '#15803d', '#b45309', '#7e22ce', '#0f172a']" contrast-with="#ffffff" name="brand" x-on:ispa-color-change="brand = $event.detail.value" />
        <p class="m-0 text-sm text-ink-muted" data-testid="value" x-text="'Current color: ' + (brand || 'none')">Current color: #81300e</p>
    </section>
    <section class="grid gap-2">
        <h3 class="m-0 text-sm font-semibold text-ink">Too light for text</h3>
        <x-ispa::color-input value="#9ca3af" contrast-with="#ffffff" size="md" />
    </section>
    <section class="grid gap-2">
        <h3 class="m-0 text-sm font-semibold text-ink">Locked</h3>
        <x-ispa::color-input value="#1d4ed8" :presets="['#81300e', '#1d4ed8', '#15803d', '#b45309', '#7e22ce', '#0f172a']" contrast-with="#ffffff" size="sm" :disabled="true" />
    </section>
</div>
