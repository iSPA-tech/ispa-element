<div class="space-y-4 p-6" x-data="{ started: false }">
    <p class="max-w-prose text-sm text-ink-muted">
        With autoplay the tabs move on by themselves. A click or a key press on the tabs ends it; the pause button starts it again. It waits while the pointer or the focus is in the panel, and never runs under reduced motion.
    </p>
    <template x-if="!started"><x-ispa::button x-on:click="started = true">Start the demo</x-ispa::button></template>
    <template x-if="started">
        <x-ispa::tabs autoplay :interval="1200" aria-label="Plans">
            <x-ispa::tab-panel key="overview" tab="Overview"><p class="text-sm">Overview of the plan.</p></x-ispa::tab-panel>
            <x-ispa::tab-panel key="usage" tab="Usage"><p class="text-sm">Usage this month.</p></x-ispa::tab-panel>
            <x-ispa::tab-panel key="billing" tab="Billing"><button type="button" class="rounded border border-border px-2 py-1 text-sm">Change card</button></x-ispa::tab-panel>
        </x-ispa::tabs>
    </template>
</div>
