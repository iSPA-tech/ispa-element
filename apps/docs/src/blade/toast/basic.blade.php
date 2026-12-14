<div class="space-y-6 p-6" x-data>
    <section class="space-y-2" aria-labelledby="toast-variants">
        <h2 id="toast-variants" class="text-sm font-semibold">Variants</h2>
        <p class="text-sm text-ink-muted">Each message leaves after 3 seconds unless a duration is given. Hover or focus a message to keep it.</p>
        <div class="flex flex-wrap gap-2">
            <x-ispa::button x-on:click="$ispaToast.success('Changes saved')">Success</x-ispa::button>
            <x-ispa::button x-on:click="$ispaToast.info('A new version is available')">Info</x-ispa::button>
            <x-ispa::button x-on:click="$ispaToast.warning('Storage is almost full', 6)">Warning (6s)</x-ispa::button>
            <x-ispa::button variant="danger" x-on:click="$ispaToast.error('Could not save. Check the connection and try again.', 0)">Error (stays)</x-ispa::button>
        </div>
    </section>

    <section class="space-y-2" aria-labelledby="toast-flow">
        <h2 id="toast-flow" class="text-sm font-semibold">Loading, then a result</h2>
        <p class="text-sm text-ink-muted">The same key makes the second message replace the first in place.</p>
        <div class="flex flex-wrap gap-2">
            <x-ispa::button variant="primary" x-on:click="$ispaToast.loading({ content: 'Publishing the post', key: 'publish', duration: 0 }); setTimeout(() => $ispaToast.success({ content: 'Post published', key: 'publish' }), 1200)">Publish</x-ispa::button>
            <x-ispa::button variant="ghost" x-on:click="$ispaToast.destroy()">Close all</x-ispa::button>
        </div>
    </section>
</div>
