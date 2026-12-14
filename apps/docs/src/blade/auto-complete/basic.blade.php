@php
    $names = ['Nguyễn Văn An', 'Nguyễn Thị Bình', 'Trần Cường', 'Lê Dung'];
    $domains = ['ispa.io', 'ispa.tech', 'ispa.vn'];
@endphp
<div class="max-w-xl space-y-6 p-6" x-data="{ name: '', domain: 'ispa' }">
    <section class="space-y-2" aria-labelledby="ac-basic">
        <h2 id="ac-basic" class="text-sm font-semibold">Suggestions while typing; any text is allowed</h2>
        <x-ispa::auto-complete name="name" :options="$names" allow-clear placeholder="Họ và tên" aria-label="Full name" class="w-64" data-testid="name" x-model="name" />
        <p class="text-sm text-ink-muted" data-testid="name-value" x-text="`Name: ${name}`">Name: </p>
    </section>

    <section class="space-y-2" aria-labelledby="ac-states">
        <h2 id="ac-states" class="text-sm font-semibold">Strings as options, and states</h2>
        <x-ispa::auto-complete name="domain" value="ispa" :options="$domains" aria-label="Domain" class="w-64" x-model="domain" />
        <x-ispa::auto-complete value="Cannot edit" :options="$domains" disabled aria-label="Disabled" class="w-64" />
    </section>
</div>
