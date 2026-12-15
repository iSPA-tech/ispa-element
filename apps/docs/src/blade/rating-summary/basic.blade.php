@php
    $distribution = [5 => 812, 4 => 304, 3 => 71, 2 => 29, 1 => 18];
@endphp
<div class="grid gap-10 p-6 sm:grid-cols-2">
    <section class="grid gap-3">
        <h3 class="m-0 text-sm font-semibold text-ink">With reviews</h3>
        <x-ispa::rating-summary :average="4.6" :count="1234" :distribution="$distribution" />
    </section>
    <section class="grid gap-3">
        <h3 class="m-0 text-sm font-semibold text-ink">No reviews yet</h3>
        <x-ispa::rating-summary :average="0" :count="0" />
    </section>
    <section class="grid gap-3 sm:col-span-2" x-data="{ star: null }">
        <h3 class="m-0 text-sm font-semibold text-ink">Filter by star</h3>
        <x-ispa::rating-summary :average="4.6" :count="1234" :distribution="$distribution" :filterable="true" class="max-w-md" x-on:ispa-rating-filter="star = $event.detail.value" />
        <p class="m-0 text-sm text-ink-muted" data-testid="picked" x-text="star === null ? 'Showing all reviews' : 'Showing ' + star + '-star reviews'">Showing all reviews</p>
    </section>
</div>
