<div class="space-y-6 p-6" x-data>
    <section class="space-y-2" aria-labelledby="notification-types">
        <h2 id="notification-types" class="text-sm font-semibold">Types</h2>
        <p class="text-sm text-ink-muted">A notification leaves after 4.5 seconds unless a duration is given. Hover or focus it to keep it.</p>
        <div class="flex flex-wrap gap-2">
            <x-ispa::button x-on:click="$ispaNotify.success({ message: 'Order shipped', description: 'The customer gets an email with the tracking number.' })">Success</x-ispa::button>
            <x-ispa::button x-on:click="$ispaNotify.info({ message: 'Maintenance on Sunday', description: 'The admin is read-only from 02:00 to 03:00.' })">Info</x-ispa::button>
            <x-ispa::button x-on:click="$ispaNotify.warning({ message: 'Storage is almost full', description: 'You have used 9.4 of 10 GB.', duration: 8 })">Warning (8s)</x-ispa::button>
            <x-ispa::button variant="danger" x-on:click="$ispaNotify.error({ message: 'Payment failed', description: 'The card was declined. Update the card to keep the site online.', duration: 0 })">Error (stays)</x-ispa::button>
            <x-ispa::button x-on:click="$ispaNotify.open({ message: 'Plain, without an icon', duration: 0 })">Plain</x-ispa::button>
        </div>
    </section>

    <section class="space-y-2" aria-labelledby="notification-flow">
        <h2 id="notification-flow" class="text-sm font-semibold">Replace and close by key</h2>
        <div class="flex flex-wrap gap-2">
            <x-ispa::button variant="primary" x-on:click="$ispaNotify.info({ message: 'Backup running', description: 'Copying 214 files.', key: 'backup', duration: 0 }); setTimeout(() => $ispaNotify.success({ message: 'Backup finished', description: 'Saved 214 files.', key: 'backup' }), 1200)">Run a backup</x-ispa::button>
            <x-ispa::button x-on:click="$ispaNotify.info({ message: 'A new version is ready', description: 'Reload the page to get it.', key: 'update', duration: 0 })">Offer an update</x-ispa::button>
            <x-ispa::button x-on:click="$ispaNotify.dismiss('update')">Withdraw the update</x-ispa::button>
            <x-ispa::button variant="ghost" x-on:click="$ispaNotify.dismiss()">Close all</x-ispa::button>
        </div>
    </section>
</div>
