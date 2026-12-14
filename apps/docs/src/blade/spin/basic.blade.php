<div class="space-y-6 p-6">
    <section class="space-y-3" aria-labelledby="spin-sizes">
        <h2 id="spin-sizes" class="text-sm font-semibold">Alone</h2>
        <div class="flex flex-wrap items-center gap-8">
            <x-ispa::spin size="small" />
            <x-ispa::spin />
            <x-ispa::spin size="large" />
            <x-ispa::spin tip="Loading orders" />
        </div>
    </section>

    <section class="space-y-3" aria-labelledby="spin-content" x-data="{ loading: true }">
        <h2 id="spin-content" class="text-sm font-semibold">Over content</h2>
        {{-- The server draws one state; a page that toggles it renders both and shows one. --}}
        <template x-if="loading">
            <x-ispa::spin tip="Refreshing">
                <x-ispa::box class="max-w-md">
                    <h3 class="text-sm font-semibold">Monthly report</h3>
                    <p class="text-sm text-ink-muted">While it loads, the content is dimmed and cannot be used.</p>
                    <x-ispa::button data-testid="inside">Download</x-ispa::button>
                </x-ispa::box>
            </x-ispa::spin>
        </template>
        <template x-if="!loading">
            <x-ispa::spin :spinning="false">
                <x-ispa::box class="max-w-md">
                    <h3 class="text-sm font-semibold">Monthly report</h3>
                    <p class="text-sm text-ink-muted">While it loads, the content is dimmed and cannot be used.</p>
                    <x-ispa::button data-testid="inside">Download</x-ispa::button>
                </x-ispa::box>
            </x-ispa::spin>
        </template>
        <x-ispa::button data-testid="toggle" x-on:click="loading = !loading" x-text="loading ? 'Finish loading' : 'Load again'">Finish loading</x-ispa::button>
    </section>
</div>
