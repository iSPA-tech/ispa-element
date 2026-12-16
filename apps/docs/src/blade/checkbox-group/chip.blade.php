@php
    $topics = ['Tin tức', 'Mẹo hay', 'Ưu đãi', 'Sự kiện', 'Tuyển dụng'];
@endphp
<div class="max-w-xl space-y-6 p-6" x-data="{ chosen: 1 }">
    <section class="space-y-2" aria-labelledby="chip-topics">
        <h2 id="chip-topics" class="text-sm font-semibold">Chips</h2>
        <x-ispa::checkbox-group name="topics" :model-value="['Mẹo hay']" look="chip" :options="$topics" aria-labelledby="chip-topics" x-on:change="chosen = $el.querySelectorAll('input:checked').length" />
        <p class="text-sm text-ink-muted" data-testid="chosen" x-text="`Chosen: ${chosen}`">Chosen: 1</p>
    </section>

    <section class="space-y-2" aria-labelledby="chip-max">
        <h2 id="chip-max" class="text-sm font-semibold">Chips, at most two</h2>
        <x-ispa::checkbox-group name="pair" :model-value="['Tin tức']" look="chip" :max="2" :options="$topics" aria-labelledby="chip-max" />
    </section>
</div>
