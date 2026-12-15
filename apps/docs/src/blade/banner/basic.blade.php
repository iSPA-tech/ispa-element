<div class="min-h-80 p-6 pt-20">
    <x-ispa::banner storage-key="gate-news" label="News">
        We shipped the new release. Read what changed.
    </x-ispa::banner>
    <x-ispa::banner variant="consent" storage-key="gate-cookies" label="Cookies">
        We use cookies to remember your language. You can change this at any time.
        <x-slot:actions>
            <button type="button" x-on:click="close()" class="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-on-primary">Accept</button>
            <button type="button" x-on:click="close()" class="rounded-md px-3 py-1.5 text-sm font-medium text-ink inset-ring inset-ring-border-strong">Decline</button>
        </x-slot:actions>
    </x-ispa::banner>
    <p class="text-sm/6 text-ink-muted">The page keeps working behind the banners; closing one remembers the choice on this device.</p>
</div>
