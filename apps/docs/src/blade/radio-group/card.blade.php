@php
    $plans = [
        ['label' => 'Khởi đầu', 'value' => 'starter', 'description' => 'Một website, hỗ trợ qua email.', 'extra' => '99.000đ'],
        ['label' => 'Chuyên nghiệp', 'value' => 'pro', 'description' => 'Nhiều website và đội nhóm cùng làm việc.', 'extra' => '299.000đ'],
        ['label' => 'Đại lý', 'value' => 'agency', 'description' => 'Đang tạm ngừng nhận đăng ký.', 'extra' => '899.000đ', 'disabled' => true],
    ];
@endphp
<div class="max-w-2xl space-y-6 p-6" x-data="{ plan: 'pro' }">
    <section class="space-y-2" aria-labelledby="card-plans">
        <h2 id="card-plans" class="text-sm font-semibold">Cards in two columns</h2>
        <x-ispa::radio-group name="plan" model-value="pro" option-type="card" :cols="2" :options="$plans" aria-labelledby="card-plans" x-on:change="plan = $event.target.value" />
        <p class="text-sm text-ink-muted" data-testid="plan" x-text="`Plan: ${plan}`">Plan: pro</p>
    </section>
</div>
