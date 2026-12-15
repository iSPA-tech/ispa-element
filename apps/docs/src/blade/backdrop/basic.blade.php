<div class="grid gap-6 p-6">
    <section class="relative isolate overflow-hidden rounded-lg border border-border px-6 py-16 text-center" data-testid="grid">
        <x-ispa::backdrop />
        <h2 class="text-2xl font-semibold text-ink">A grid that fades out</h2>
        <p class="mt-2 text-sm text-ink-muted">The default: thin lines, faded toward the edges.</p>
    </section>
    <section class="relative isolate overflow-hidden rounded-lg border border-border px-6 py-16 text-center" data-testid="dots">
        <x-ispa::backdrop variant="dots" fade="bottom" color="primary" />
        <h2 class="text-2xl font-semibold text-ink">Dots in the brand colour</h2>
        <p class="mt-2 text-sm text-ink-muted">Faded toward the bottom edge.</p>
    </section>
    <section class="relative isolate overflow-hidden rounded-lg border border-border px-6 py-16 text-center" data-testid="aurora">
        <x-ispa::backdrop variant="aurora" color="primary" fade="none" />
        <h2 class="text-2xl font-semibold text-ink">Soft aurora colour</h2>
        <p class="mt-2 text-sm text-ink-muted">Three blurred blobs behind the text.</p>
    </section>
</div>
