<div class="space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="done-states">
        <h2 id="done-states" class="text-sm font-semibold">Idle, loading and done are the same width</h2>
        <div class="flex flex-wrap items-center gap-3" data-testid="states">
            <x-ispa::button variant="primary" :done="false" data-state-name="idle">Save changes</x-ispa::button>
            <x-ispa::button variant="primary" :done="false" loading data-state-name="loading">Save changes</x-ispa::button>
            <x-ispa::button variant="primary" done data-state-name="done">Save changes</x-ispa::button>
        </div>
    </section>

    <section class="space-y-2" aria-labelledby="done-variants">
        <h2 id="done-variants" class="text-sm font-semibold">The success tone of each variant</h2>
        <div class="flex flex-wrap items-center gap-3">
            <x-ispa::button done>Default</x-ispa::button>
            <x-ispa::button variant="primary" done>Primary</x-ispa::button>
            <x-ispa::button variant="dashed" done>Dashed</x-ispa::button>
            <x-ispa::button variant="ghost" done>Ghost</x-ispa::button>
            <x-ispa::button variant="link" done>Link</x-ispa::button>
            <x-ispa::button variant="blue" done>Blue</x-ispa::button>
            <x-ispa::button variant="primary" done disabled>Disabled</x-ispa::button>
        </div>
    </section>

    <section class="space-y-2" aria-labelledby="done-flash">
        <h2 id="done-flash" class="text-sm font-semibold">A flash of confirmation</h2>
        <x-ispa::button variant="primary" :done-for="1500" data-testid="flash" x-on:click="show()">Save</x-ispa::button>
    </section>
</div>
