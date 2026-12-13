<div class="max-w-xl space-y-6 p-6" x-data="{ regular: true }">
    <section class="space-y-3" aria-labelledby="switch-sizes">
        <h2 id="switch-sizes" class="text-sm font-semibold">Sizes</h2>
        <div class="flex flex-wrap items-center gap-6">
            <x-ispa::switch size="small" aria-label="Weekly summary (small)" />
            <x-ispa::switch :model-value="true" aria-label="Notifications (default)" x-model="regular" />
            <x-ispa::switch size="big" :model-value="true" color-on="primary" show-icon aria-label="Dark header (big)" />
            <x-ispa::switch :model-value="true" disabled aria-label="Locked by your plan" />
        </div>
        <p class="text-sm text-ink-muted" data-testid="state" x-text="`Default: ${regular ? 'on' : 'off'}`">Default: on</p>
    </section>

    <section class="space-y-3" aria-labelledby="switch-text">
        <h2 id="switch-text" class="text-sm font-semibold">Title, description and state text</h2>
        <x-ispa::switch title="Email alerts" desc="One message when a payment fails." text-on="On" text-off="Off" float="right" />
        <x-ispa::switch model-value="public" value-on="public" value-off="private" title="Profile" text-on="Public" text-off="Private" color-on="info" float="right" />
    </section>
</div>
