@php
    $statuses = [
        ['label' => 'Bản nháp', 'value' => 'draft'],
        ['label' => 'Chờ duyệt', 'value' => 'review', 'disabled' => true],
        ['label' => 'Đã đăng', 'value' => 'published'],
    ];
    $ranges = [['label' => '7d', 'value' => 7], ['label' => '30d', 'value' => 30], ['label' => '90d', 'value' => 90]];
@endphp
{{-- The radios are native: the arrow keys move and choose, and a change event bubbles up to the group. --}}
<div class="max-w-xl space-y-6 p-6" x-data="{ status: 'draft', view: 'list' }">
    <section class="space-y-2" aria-labelledby="radio-options">
        <h2 id="radio-options" class="text-sm font-semibold">Radios from options, one disabled</h2>
        <x-ispa::radio-group name="status" model-value="draft" :options="$statuses" aria-labelledby="radio-options" x-on:change="status = $event.target.value" />
        <p class="text-sm text-ink-muted" data-testid="status" x-text="`Status: ${status}`">Status: draft</p>
    </section>

    <section class="space-y-2" aria-labelledby="radio-buttons">
        <h2 id="radio-buttons" class="text-sm font-semibold">Button segments, solid</h2>
        <x-ispa::radio-group name="view" model-value="list" button-style="solid" aria-labelledby="radio-buttons" x-on:change="view = $event.target.value">
            <x-ispa::radio-button value="list">List</x-ispa::radio-button>
            <x-ispa::radio-button value="board">Board</x-ispa::radio-button>
            <x-ispa::radio-button value="calendar">Calendar</x-ispa::radio-button>
        </x-ispa::radio-group>
        <p class="text-sm text-ink-muted" data-testid="view" x-text="`View: ${view}`">View: list</p>
    </section>

    <section class="space-y-2" aria-labelledby="radio-outline">
        <h2 id="radio-outline" class="text-sm font-semibold">Button segments from options, outline, beside a button</h2>
        @foreach (['xs', 'sm', 'base', 'md', 'lg'] as $size)
            <div class="flex items-center gap-2" data-row="{{ $size }}">
                <x-ispa::radio-group :model-value="7" option-type="button" :size="$size" :options="$ranges" :aria-label="'Range '.$size" />
                <x-ispa::button :size="$size">Reload</x-ispa::button>
            </div>
        @endforeach
    </section>

    <section class="space-y-2" aria-labelledby="radio-disabled">
        <h2 id="radio-disabled" class="text-sm font-semibold">Disabled</h2>
        <x-ispa::radio-group model-value="a" disabled :options="['a', 'b']" aria-labelledby="radio-disabled" />
    </section>
</div>
