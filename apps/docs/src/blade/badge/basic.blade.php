<div class="space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="badge-variants">
        <h2 id="badge-variants" class="text-sm font-semibold">Variants</h2>
        <div class="flex flex-wrap items-center gap-2">
            <x-ispa::badge>Draft</x-ispa::badge>
            <x-ispa::badge variant="secondary">Archived</x-ispa::badge>
            <x-ispa::badge variant="primary">New</x-ispa::badge>
            <x-ispa::badge variant="success">Paid</x-ispa::badge>
            <x-ispa::badge variant="warning">Due soon</x-ispa::badge>
            <x-ispa::badge variant="danger">Overdue</x-ispa::badge>
            <x-ispa::badge variant="info">In review</x-ispa::badge>
        </div>
    </section>

    <section class="space-y-2" aria-labelledby="badge-sizes">
        <h2 id="badge-sizes" class="text-sm font-semibold">Sizes and dot</h2>
        <div class="flex flex-wrap items-center gap-2">
            <x-ispa::badge size="sm" variant="success" dot>Online</x-ispa::badge>
            <x-ispa::badge variant="warning" dot>Away</x-ispa::badge>
            <x-ispa::badge size="lg" variant="danger" dot>Offline</x-ispa::badge>
        </div>
    </section>

    <section class="space-y-2" aria-labelledby="badge-remove" x-data="{ tags: ['Featured', 'Liturgy', 'Youth'] }">
        <h2 id="badge-remove" class="text-sm font-semibold">Removable</h2>
        <p class="text-sm text-ink-muted">The remove button dispatches <code>dismiss</code>; the page decides what happens.</p>
        <div class="flex flex-wrap items-center gap-2">
            <template x-for="tag in tags" :key="tag">
                <x-ispa::badge variant="primary" dismissible x-on:dismiss="tags = tags.filter((t) => t !== tag)"><span x-text="tag"></span></x-ispa::badge>
            </template>
        </div>
        <p class="text-sm text-ink-muted" data-testid="tags" x-text="`Tags left: ${tags.length}`">Tags left: 3</p>
    </section>
</div>
