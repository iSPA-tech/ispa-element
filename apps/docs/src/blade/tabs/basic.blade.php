<div class="space-y-8 p-6">
    <section class="space-y-2" aria-labelledby="tabs-line" x-data="{ tab: 'profile', changes: 0 }">
        <h2 id="tabs-line" class="text-sm font-semibold">Line tabs, one disabled</h2>
        <x-ispa::tabs model-value="profile" aria-label="Account sections" x-model="tab" x-on:change.self="changes++">
            <x-ispa::tab-panel key="profile" tab="Profile">
                <p data-testid="body-profile" class="text-sm">Profile settings.</p>
                <label class="mt-2 block text-sm">Draft <input class="ml-2 rounded border border-border px-2 py-1" data-testid="draft" /></label>
            </x-ispa::tab-panel>
            <x-ispa::tab-panel key="billing" tab="Billing" disabled><p class="text-sm">Billing settings.</p></x-ispa::tab-panel>
            <x-ispa::tab-panel key="security" tab="Security"><p data-testid="body-security" class="text-sm">Security settings.</p></x-ispa::tab-panel>
            <x-ispa::tab-panel key="team"><x-slot:tab>Team <span class="ml-1 rounded-full bg-primary-soft px-1.5 text-xs">3</span></x-slot:tab><p data-testid="body-team" class="text-sm">Team members.</p></x-ispa::tab-panel>
        </x-ispa::tabs>
        <p class="text-sm text-ink-muted" data-testid="state" x-text="`Chosen: ${tab}, changes: ${changes}`">Chosen: profile, changes: 0</p>
    </section>

    <section class="space-y-2" aria-labelledby="tabs-card">
        <h2 id="tabs-card" class="text-sm font-semibold">Card tabs, large</h2>
        <x-ispa::tabs model-value="a" type="card" size="lg" aria-label="Report views">
            <x-ispa::tab-panel key="a" tab="Overview"><p class="text-sm">Overview body.</p></x-ispa::tab-panel>
            <x-ispa::tab-panel key="b" tab="Details"><p class="text-sm">Details body.</p></x-ispa::tab-panel>
        </x-ispa::tabs>
    </section>
</div>
