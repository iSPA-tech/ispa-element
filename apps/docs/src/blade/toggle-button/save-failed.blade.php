<div class="flex max-w-xl flex-wrap items-center gap-3 p-6" x-data="{ state: 'Not saved' }" x-on:ispa-toggle-button-change="
    const button = $event.target
    state = 'Saving...'
    button.dispatchEvent(new CustomEvent('ispa-toggle-button-set', { detail: { loading: true } }))
    setTimeout(() => {
        button.dispatchEvent(new CustomEvent('ispa-toggle-button-set', { detail: { pressed: false, loading: false } }))
        state = 'Not saved'
    }, 600)
">
    <x-ispa::toggle-button label="Save post" icon="bookmark" />
    <p class="text-sm text-ink-muted" role="status" x-text="state">Not saved</p>
</div>
