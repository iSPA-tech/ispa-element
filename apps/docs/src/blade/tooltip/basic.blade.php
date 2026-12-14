<div class="space-y-6 p-6" x-data="{ pinned: false }">
    <section class="space-y-2" aria-labelledby="tooltip-basic">
        <h2 id="tooltip-basic" class="text-sm font-semibold">Hover or focus</h2>
        <p class="text-sm text-ink-muted">The hint is in the markup and linked to its trigger with aria-describedby. It opens on hover after a short delay and at once on keyboard focus.</p>
        <div class="flex flex-wrap items-center gap-3 pt-8">
            <x-ispa::tooltip title="Copy the link to this post">
                <x-ispa::button>Copy link</x-ispa::button>
            </x-ispa::tooltip>
            <x-ispa::tooltip title="Opens below when there is room" placement="bottom">
                <x-ispa::button>Below</x-ispa::button>
            </x-ispa::tooltip>
            <x-ispa::tooltip placement="right">
                <x-slot:title>
                    Markup works too: <strong>3 of 10</strong> seats used
                </x-slot:title>
                <x-ispa::button variant="ghost">With markup</x-ispa::button>
            </x-ispa::tooltip>
            <x-ispa::tooltip title="Shown on a link as well">
                <a class="text-sm text-primary-ink underline" href="#tooltip-basic">A link</a>
            </x-ispa::tooltip>
        </div>
    </section>

    <section class="space-y-2" aria-labelledby="tooltip-disabled">
        <h2 id="tooltip-disabled" class="text-sm font-semibold">Disabled trigger</h2>
        <p class="text-sm text-ink-muted">A disabled button gets no events, so the tooltip makes its wrapper focusable: the reason can be read by pointer and by keyboard.</p>
        <div class="pt-8">
            <x-ispa::tooltip title="Only the site owner can delete the site">
                <x-ispa::button variant="danger" disabled>Delete the site</x-ispa::button>
            </x-ispa::tooltip>
        </div>
    </section>

    <section class="space-y-2" aria-labelledby="tooltip-open">
        <h2 id="tooltip-open" class="text-sm font-semibold">Controlled</h2>
        <div class="flex flex-wrap items-center gap-3 pt-8">
            <x-ispa::tooltip title="Pinned from outside" x-model="pinned">
                <x-ispa::badge variant="info">Status</x-ispa::badge>
            </x-ispa::tooltip>
            <x-ispa::button data-testid="pin" x-on:click="pinned = !pinned" x-text="pinned ? 'Hide the tooltip' : 'Show the tooltip'">Show the tooltip</x-ispa::button>
        </div>
    </section>
</div>
