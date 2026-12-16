<div class="grid max-w-md justify-items-start gap-6 p-6" x-data="{ last: '' }" x-on:change="last = $event.detail">
    <p class="text-xs text-ink-muted">Segmented</p>
    <x-ispa::theme-switch data-testid="segmented" />
    <p class="text-xs text-ink-muted">Toggle</p>
    <x-ispa::theme-switch variant="toggle" data-testid="toggle" />
    <p class="text-sm text-ink" data-testid="last">Last choice: <span x-text="last || 'none'">none</span></p>
</div>
