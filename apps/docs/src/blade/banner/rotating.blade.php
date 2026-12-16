@php
    $messages = ['Giao hàng miễn phí trong tuần này', 'Bộ sưu tập mới đã có tại cửa hàng', 'Đặt lịch hẹn để được tư vấn riêng'];
@endphp
{{-- The fast demo starts only when asked, so the page is still while it is looked at. The first banner turns over once a minute. --}}
<div class="min-h-80 max-w-xl space-y-4 p-6 pt-20" x-data="{ started: false }">
    <x-ispa::banner label="News" :messages="$messages" :interval="60000" />
    <p class="text-sm/6 text-ink-muted">
        With two or more messages the banner shows one at a time. It waits while the pointer or the focus is on it, and never turns over by itself under reduced motion.
    </p>
    <template x-if="!started"><x-ispa::button x-on:click="started = true">Start the demo</x-ispa::button></template>
    <template x-if="started"><x-ispa::banner variant="popup" label="Demo" :messages="$messages" :interval="1200" :dismissible="false" /></template>
</div>
