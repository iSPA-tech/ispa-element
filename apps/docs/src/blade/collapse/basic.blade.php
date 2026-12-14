<div class="space-y-8 p-6">
    <section class="space-y-2" aria-labelledby="collapse-multi" x-data="{ open: ['a'] }">
        <h2 id="collapse-multi" class="text-sm font-semibold">Several open</h2>
        <x-ispa::collapse :model-value="['a']" x-on:change.self="open = $event.detail">
            <x-ispa::collapse-panel key="a" header="Shipping"><p class="text-sm">Ships in two days.</p></x-ispa::collapse-panel>
            <x-ispa::collapse-panel key="b">
                <x-slot:header>Billing</x-slot:header>
                <x-slot:extra><span class="text-xs text-ink-muted">3 invoices</span></x-slot:extra>
                <p class="text-sm">Invoices are monthly.</p>
            </x-ispa::collapse-panel>
            <x-ispa::collapse-panel key="c" header="Returns"><p class="text-sm">Thirty days to return.</p></x-ispa::collapse-panel>
        </x-ispa::collapse>
        {{-- The panels are native <details>: the open keys are read back from the `change` event Alpine dispatches. --}}
        <p class="text-sm text-ink-muted" data-testid="open" x-text="'Open: ' + (open.join(',') || 'none')">Open: a</p>
    </section>

    <section class="space-y-2" aria-labelledby="collapse-accordion" x-data="{ one: 'x' }">
        <h2 id="collapse-accordion" class="text-sm font-semibold">Accordion, ghost</h2>
        <x-ispa::collapse model-value="x" accordion ghost x-on:change.self="one = $event.detail">
            <x-ispa::collapse-panel key="x" header="First"><p class="text-sm">First body.</p></x-ispa::collapse-panel>
            <x-ispa::collapse-panel key="y" header="Second"><p class="text-sm">Second body.</p></x-ispa::collapse-panel>
        </x-ispa::collapse>
        <p class="text-sm text-ink-muted" data-testid="one" x-text="'Open: ' + (one ?? 'none')">Open: x</p>
    </section>
</div>
