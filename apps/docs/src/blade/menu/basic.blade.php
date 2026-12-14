<div class="space-y-6 p-6" x-data="{ selected: ['b'], log: 'Nothing yet' }">
    <section class="space-y-2" aria-labelledby="menu-basic">
        <h2 id="menu-basic" class="text-sm font-semibold">Selectable menu</h2>
        <p class="text-sm text-ink-muted">ArrowUp and ArrowDown move, Home and End jump, a typed letter finds an item, Enter and Space choose.</p>
        <x-ispa::menu :selected-keys="['b']" class="w-56" x-model="selected" x-on:menu-click="log = 'Clicked ' + $event.detail.key">
            <x-ispa::menu-item key="a">Overview</x-ispa::menu-item>
            <x-ispa::menu-item key="b">Reports</x-ispa::menu-item>
            <x-ispa::menu-item key="c" disabled>Billing</x-ispa::menu-item>
            <x-ispa::menu-divider />
            <x-ispa::menu-item key="d" danger>Close the account</x-ispa::menu-item>
        </x-ispa::menu>
        <p class="text-sm text-ink-muted" data-testid="log" x-text="log">Nothing yet</p>
    </section>

    <section class="space-y-2" aria-labelledby="menu-links">
        <h2 id="menu-links" class="text-sm font-semibold">Links</h2>
        <x-ispa::menu class="w-56" mode="inline">
            <x-ispa::menu-item key="docs" href="#menu-basic">Back to the first menu</x-ispa::menu-item>
        </x-ispa::menu>
    </section>
</div>
