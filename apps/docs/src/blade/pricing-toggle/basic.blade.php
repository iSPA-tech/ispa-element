{{-- Inspired by Lucian UX/UI Prompt #056 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#056 --}}
{{-- lang: vi --}}
{{-- Port: the lab page as an example of the pricing-toggle Blade component, on the expressive motion preset. Prices are for illustration only. --}}
@php
    $plans = [
        ['name' => 'Cơ bản', 'hint' => 'Một không gian làm việc', 'monthly' => 199000, 'yearly' => 166000, 'features' => ['3 dự án', '40 mẫu cơ bản', 'Lưu lịch sử 7 ngày']],
        [
            'name' => 'Pro',
            'hint' => 'Làm việc nhóm, lưu lịch sử không giới hạn',
            'monthly' => 399000,
            'yearly' => 333000,
            'features' => ['Không giới hạn dự án', 'Mời tối đa 10 người', 'Lưu lịch sử không giới hạn', 'Hỗ trợ ưu tiên'],
            'recommended' => true,
        ],
    ];
@endphp
<div class="flex justify-center p-4 sm:p-6" data-motion="expressive">
    <x-ispa::pricing-toggle :plans="$plans" :plan="1" yearly-note="Tặng 2 tháng">
        <x-slot:action>
            <x-ispa::button variant="primary" size="lg" block data-testid="start"><span>Bắt đầu với gói <span x-text="selected.name">Pro</span></span></x-ispa::button>
        </x-slot:action>
    </x-ispa::pricing-toggle>
</div>
