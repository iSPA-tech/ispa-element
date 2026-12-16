<div class="grid max-w-md gap-4 p-6" x-data="{ retried: false }" x-on:ispa-save-status-retry="retried = true">
    <p class="text-xs text-ink-muted">Idle (nothing to see)</p>
    <x-ispa::save-status id="draft" data-testid="idle" />
    <p class="text-xs text-ink-muted">Saving</p>
    <x-ispa::save-status state="saving" data-testid="saving" />
    <p class="text-xs text-ink-muted">Saved</p>
    <x-ispa::save-status state="saved" saved-at="2026-12-31T23:58:00Z" locale="en" data-testid="saved" />
    <p class="text-xs text-ink-muted">Could not save</p>
    <x-ispa::save-status state="error" data-testid="error" />
    <p class="text-sm text-ink" data-testid="retried" style="display: none" x-show="retried">Retrying</p>
</div>
