{{-- Prices are for illustration only. --}}
@php
    $plans = [
        ['name' => 'Basic', 'hint' => 'One workspace', 'monthly' => 12, 'yearly' => 10, 'features' => ['3 projects', '40 basic templates', '7 days of history']],
        [
            'name' => 'Pro',
            'hint' => 'For teams, with unlimited history',
            'monthly' => 24,
            'yearly' => 20,
            'features' => ['Unlimited projects', 'Up to 10 members', 'Unlimited history', 'Priority support'],
            'recommended' => true,
        ],
    ];
@endphp
<div class="flex justify-center p-4 sm:p-6" data-motion="expressive">
    <x-ispa::pricing-toggle :plans="$plans" :plan="1" currency="USD" yearly-note="2 months free">
        <x-slot:action>
            <x-ispa::button variant="primary" size="lg" block data-testid="start"><span>Start with <span x-text="selected.name">Pro</span></span></x-ispa::button>
        </x-slot:action>
    </x-ispa::pricing-toggle>
</div>
