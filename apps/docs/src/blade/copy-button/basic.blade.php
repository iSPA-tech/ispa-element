<div class="grid max-w-xl grid-cols-[minmax(0,1fr)] gap-6 p-6">
    <div class="flex items-center justify-between gap-3 rounded-lg bg-surface-sunken p-3">
        <code class="min-w-0 truncate text-sm">sk_live_51Hx9aQ2eZvKG</code>
        <x-ispa::copy-button value="sk_live_51Hx9aQ2eZvKG" label="Copy key" />
    </div>
    <div class="flex items-center justify-between gap-3 rounded-lg bg-surface-sunken p-3">
        <code id="install" class="min-w-0 truncate text-sm">npm i @ispa-tech/element-vue</code>
        <x-ispa::copy-button target="#install" variant="primary" label="Copy command" />
    </div>
    <div class="flex items-center gap-3">
        <span class="text-sm text-ink-muted">Share link</span>
        <x-ispa::copy-button value="https://example.com/share/abc" label="Copy link"><span class="sr-only">Copy link</span></x-ispa::copy-button>
    </div>
</div>
