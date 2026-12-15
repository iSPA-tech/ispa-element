<div class="grid grid-cols-[minmax(0,1fr)] gap-10 p-6">
    <section>
        <h2 class="mb-4 text-center text-sm font-medium text-ink-muted">Static grid (default)</h2>
        <x-ispa::logo-marquee label="Our customers">
        <svg class="h-8 w-auto text-ink-muted" viewBox="0 0 110 32" role="img" aria-label="Acme"><rect width="32" height="32" rx="8" fill="currentColor" opacity=".25" /><text x="40" y="22" font-size="16" font-weight="600" fill="currentColor">Acme</text></svg>
        <svg class="h-8 w-auto text-ink-muted" viewBox="0 0 110 32" role="img" aria-label="Globex"><rect width="32" height="32" rx="8" fill="currentColor" opacity=".25" /><text x="40" y="22" font-size="16" font-weight="600" fill="currentColor">Globex</text></svg>
        <svg class="h-8 w-auto text-ink-muted" viewBox="0 0 110 32" role="img" aria-label="Initech"><rect width="32" height="32" rx="8" fill="currentColor" opacity=".25" /><text x="40" y="22" font-size="16" font-weight="600" fill="currentColor">Initech</text></svg>
        <svg class="h-8 w-auto text-ink-muted" viewBox="0 0 110 32" role="img" aria-label="Umbrella"><rect width="32" height="32" rx="8" fill="currentColor" opacity=".25" /><text x="40" y="22" font-size="16" font-weight="600" fill="currentColor">Umbrella</text></svg>
        <svg class="h-8 w-auto text-ink-muted" viewBox="0 0 110 32" role="img" aria-label="Hooli"><rect width="32" height="32" rx="8" fill="currentColor" opacity=".25" /><text x="40" y="22" font-size="16" font-weight="600" fill="currentColor">Hooli</text></svg>
        </x-ispa::logo-marquee>
    </section>
    <section>
        <h2 class="mb-4 text-center text-sm font-medium text-ink-muted">Loop</h2>
        <x-ispa::logo-marquee autoplay :duration="30" label="Our partners">
        <svg class="h-8 w-auto text-ink-muted" viewBox="0 0 110 32" role="img" aria-label="Acme"><rect width="32" height="32" rx="8" fill="currentColor" opacity=".25" /><text x="40" y="22" font-size="16" font-weight="600" fill="currentColor">Acme</text></svg>
        <svg class="h-8 w-auto text-ink-muted" viewBox="0 0 110 32" role="img" aria-label="Globex"><rect width="32" height="32" rx="8" fill="currentColor" opacity=".25" /><text x="40" y="22" font-size="16" font-weight="600" fill="currentColor">Globex</text></svg>
        <svg class="h-8 w-auto text-ink-muted" viewBox="0 0 110 32" role="img" aria-label="Initech"><rect width="32" height="32" rx="8" fill="currentColor" opacity=".25" /><text x="40" y="22" font-size="16" font-weight="600" fill="currentColor">Initech</text></svg>
        <svg class="h-8 w-auto text-ink-muted" viewBox="0 0 110 32" role="img" aria-label="Umbrella"><rect width="32" height="32" rx="8" fill="currentColor" opacity=".25" /><text x="40" y="22" font-size="16" font-weight="600" fill="currentColor">Umbrella</text></svg>
        <svg class="h-8 w-auto text-ink-muted" viewBox="0 0 110 32" role="img" aria-label="Hooli"><rect width="32" height="32" rx="8" fill="currentColor" opacity=".25" /><text x="40" y="22" font-size="16" font-weight="600" fill="currentColor">Hooli</text></svg>
        </x-ispa::logo-marquee>
    </section>
</div>
