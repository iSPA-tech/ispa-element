@php
    $statuses = [
        ['label' => 'Bản nháp', 'value' => 'draft'],
        ['label' => 'Chờ duyệt', 'value' => 'review'],
        ['label' => 'Đã đăng', 'value' => 'published'],
        ['label' => 'Lưu trữ', 'value' => 'archived', 'disabled' => true],
    ];
    $dayOptions = [
        ['label' => 'Thứ hai', 'value' => 'mon'],
        ['label' => 'Thứ ba', 'value' => 'tue'],
        ['label' => 'Thứ tư', 'value' => 'wed'],
        ['label' => 'Thứ năm', 'value' => 'thu'],
    ];
    $sizes = ['xs', 'sm', 'base', 'md', 'lg'];
@endphp
<div class="max-w-xl space-y-6 p-6" x-data="{ status: 'review', city: '', days: ['mon'], keywords: ['tin tức'] }">
    <section class="space-y-2" aria-labelledby="select-single">
        <h2 id="select-single" class="text-sm font-semibold">One value, with clear</h2>
        {{-- Without search, several values or tags the select is a native select: it posts with no JavaScript. --}}
        <x-ispa::select name="status" value="review" :options="$statuses" allow-clear placeholder="Trạng thái" aria-label="Status" class="w-56" data-testid="status" x-model="status" />
        <p class="text-sm text-ink-muted" data-testid="status-value" x-text="`Status: ${status}`">Status: review</p>
    </section>

    <section class="space-y-2" aria-labelledby="select-search">
        <h2 id="select-search" class="text-sm font-semibold">Search, with option elements in groups</h2>
        <x-ispa::select name="city" show-search option-filter-prop="label" placeholder="Chọn thành phố" aria-label="City" class="w-56" data-testid="city" x-model="city">
            <x-ispa::select-opt-group label="Miền Bắc">
                <x-ispa::select-option value="1">Hà Nội</x-ispa::select-option>
                <x-ispa::select-option value="2">Hải Phòng</x-ispa::select-option>
            </x-ispa::select-opt-group>
            <x-ispa::select-opt-group label="Miền Nam">
                <x-ispa::select-option value="3">Cần Thơ</x-ispa::select-option>
                <x-ispa::select-option value="4" label="Sài Gòn"><strong>Sài Gòn</strong></x-ispa::select-option>
            </x-ispa::select-opt-group>
        </x-ispa::select>
        <p class="text-sm text-ink-muted" data-testid="city-value" x-text="`City: ${city ?? ''}`">City: </p>
    </section>

    <section class="space-y-2" aria-labelledby="select-multiple">
        <h2 id="select-multiple" class="text-sm font-semibold">Several values, and tags</h2>
        <x-ispa::select name="days" multiple :value="['mon']" :options="$dayOptions" placeholder="Ngày" aria-label="Days" class="w-80" data-testid="days" x-model="days" />
        <x-ispa::select name="keywords" mode="tags" :value="['tin tức']" :options="[]" :token-separators="[',']" placeholder="Từ khoá" aria-label="Keywords" class="w-80" data-testid="keywords" x-model="keywords" />
        <p class="text-sm text-ink-muted" data-testid="keywords-value" x-text="`Keywords: ${keywords.join(' | ')}`">Keywords: tin tức</p>
    </section>

    <section class="space-y-2" aria-labelledby="select-states">
        <h2 id="select-states" class="text-sm font-semibold">States</h2>
        <div class="flex flex-wrap gap-2">
            <x-ispa::select value="draft" :options="$statuses" disabled aria-label="Disabled" class="w-40" />
            <x-ispa::select :options="[]" loading placeholder="Đang tải" aria-label="Loading" class="w-40" />
            <x-ispa::select value="draft" :options="$statuses" status="error" aria-label="With an error" class="w-40" />
        </div>
    </section>

    <section class="space-y-2" aria-labelledby="select-sizes">
        <h2 id="select-sizes" class="text-sm font-semibold">Sizes, level with an input and a button</h2>
        @foreach ($sizes as $size)
            <div class="flex items-center gap-2" data-row="{{ $size }}">
                <x-ispa::select value="draft" :options="$statuses" :size="$size" aria-label="Select {{ $size }}" class="w-36" />
                <x-ispa::input :value="$size" :size="$size" aria-label="Input {{ $size }}" class="w-28" />
                <x-ispa::button :size="$size">Save</x-ispa::button>
            </div>
        @endforeach
    </section>
</div>
