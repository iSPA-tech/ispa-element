<div class="grid grid-cols-[minmax(0,1fr)] gap-10 p-6">
    <section class="max-w-2xl">
        <h2 class="mb-3 text-sm font-medium text-ink-muted">One slide, 16/9</h2>
        <x-ispa::carousel label="Gallery" aspect="16/9" loop>
            <x-ispa::carousel-item><svg class="size-full" viewBox="0 0 320 180" role="img" aria-label="Photo 1" preserveAspectRatio="xMidYMid slice"><rect width="320" height="180" fill="#6366f1" /><text x="160" y="100" text-anchor="middle" font-size="28" fill="#fff">Photo 1</text></svg></x-ispa::carousel-item>
            <x-ispa::carousel-item><svg class="size-full" viewBox="0 0 320 180" role="img" aria-label="Photo 2" preserveAspectRatio="xMidYMid slice"><rect width="320" height="180" fill="#0ea5e9" /><text x="160" y="100" text-anchor="middle" font-size="28" fill="#fff">Photo 2</text></svg></x-ispa::carousel-item>
            <x-ispa::carousel-item><svg class="size-full" viewBox="0 0 320 180" role="img" aria-label="Photo 3" preserveAspectRatio="xMidYMid slice"><rect width="320" height="180" fill="#10b981" /><text x="160" y="100" text-anchor="middle" font-size="28" fill="#fff">Photo 3</text></svg></x-ispa::carousel-item>
        </x-ispa::carousel>
    </section>
    <section>
        <h2 class="mb-3 text-sm font-medium text-ink-muted">Three in view</h2>
        <x-ispa::carousel label="Cards" :per-view="3">
            <x-ispa::carousel-item><div class="mx-2 rounded-lg bg-surface-sunken p-6 text-sm text-ink"><strong class="block">Highlight 1</strong>A short note about this slide.</div></x-ispa::carousel-item>
            <x-ispa::carousel-item><div class="mx-2 rounded-lg bg-surface-sunken p-6 text-sm text-ink"><strong class="block">Highlight 2</strong>A short note about this slide.</div></x-ispa::carousel-item>
            <x-ispa::carousel-item><div class="mx-2 rounded-lg bg-surface-sunken p-6 text-sm text-ink"><strong class="block">Highlight 3</strong>A short note about this slide.</div></x-ispa::carousel-item>
            <x-ispa::carousel-item><div class="mx-2 rounded-lg bg-surface-sunken p-6 text-sm text-ink"><strong class="block">Highlight 4</strong>A short note about this slide.</div></x-ispa::carousel-item>
            <x-ispa::carousel-item><div class="mx-2 rounded-lg bg-surface-sunken p-6 text-sm text-ink"><strong class="block">Highlight 5</strong>A short note about this slide.</div></x-ispa::carousel-item>
            <x-ispa::carousel-item><div class="mx-2 rounded-lg bg-surface-sunken p-6 text-sm text-ink"><strong class="block">Highlight 6</strong>A short note about this slide.</div></x-ispa::carousel-item>
        </x-ispa::carousel>
    </section>
    <section class="max-w-2xl">
        <h2 class="mb-3 text-sm font-medium text-ink-muted">Autoplay, with a pause button</h2>
        <x-ispa::carousel label="Highlights" aspect="16/9" autoplay :interval="4000">
            <x-ispa::carousel-item><svg class="size-full" viewBox="0 0 320 180" role="img" aria-label="Photo 2" preserveAspectRatio="xMidYMid slice"><rect width="320" height="180" fill="#0ea5e9" /><text x="160" y="100" text-anchor="middle" font-size="28" fill="#fff">Photo 2</text></svg></x-ispa::carousel-item>
            <x-ispa::carousel-item><svg class="size-full" viewBox="0 0 320 180" role="img" aria-label="Photo 3" preserveAspectRatio="xMidYMid slice"><rect width="320" height="180" fill="#10b981" /><text x="160" y="100" text-anchor="middle" font-size="28" fill="#fff">Photo 3</text></svg></x-ispa::carousel-item>
            <x-ispa::carousel-item><svg class="size-full" viewBox="0 0 320 180" role="img" aria-label="Photo 4" preserveAspectRatio="xMidYMid slice"><rect width="320" height="180" fill="#f59e0b" /><text x="160" y="100" text-anchor="middle" font-size="28" fill="#fff">Photo 4</text></svg></x-ispa::carousel-item>
        </x-ispa::carousel>
    </section>
</div>
