<div class="space-y-4 p-6">
    <p class="flex flex-wrap items-center gap-3">
        <x-ispa::icon icon="inbox-outline" />
        <x-ispa::icon icon="arrow-up" />
        <x-ispa::icon icon="arrow-down" />
        <span class="text-sm text-ink-muted">Names from the icon config, 24px by default</span>
    </p>
    <p class="flex flex-wrap items-center gap-3">
        <x-ispa::icon icon="check" :size="16" />
        <x-ispa::icon icon="check" :size="32" />
        <x-ispa::icon icon="check" size="3rem" />
        <span class="text-sm text-ink-muted">Sizes 16, 32 and 3rem</span>
    </p>
    <p class="flex flex-wrap items-center gap-3 text-primary-ink">
        <x-ispa::icon icon="inbox-outline" />
        <x-ispa::icon path="M4 4h16v16H4z" />
        <span class="text-sm">Takes the text colour; the second icon is a raw path</span>
    </p>
    <p class="flex flex-wrap items-center gap-3">
        <x-ispa::icon />
        <span class="text-sm text-ink-muted">No name given: the fallback icon</span>
    </p>
</div>
