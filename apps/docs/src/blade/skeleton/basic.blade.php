<div class="max-w-xl space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="skeleton-lines">
        <h2 id="skeleton-lines" class="text-sm font-semibold">Lines</h2>
        <x-ispa::skeleton />
    </section>
    <section class="space-y-2" aria-labelledby="skeleton-avatar">
        <h2 id="skeleton-avatar" class="text-sm font-semibold">With an avatar</h2>
        <x-ispa::skeleton avatar :lines="2" />
    </section>
    <section class="space-y-2" aria-labelledby="skeleton-loaded">
        <h2 id="skeleton-loaded" class="text-sm font-semibold">Loaded</h2>
        <x-ispa::skeleton :loading="false">
            <p class="text-sm text-ink-muted">When <code>loading</code> is false, the slot is rendered instead of the lines.</p>
        </x-ispa::skeleton>
    </section>
</div>
