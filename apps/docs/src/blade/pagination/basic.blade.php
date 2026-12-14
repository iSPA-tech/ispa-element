{{-- The pages are links to the same page with `?page=N`: the examples read the page from the address, so each section shows the page the address names. --}}
<div class="space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="pagination-basic">
        <h2 id="pagination-basic" class="text-sm font-semibold">Pages, size changer and total</h2>
        <x-ispa::pagination
            :total="500"
            :page-size="(int) request('per_page', 10)"
            show-size-changer
            :show-total="fn ($total, $range) => $range[0].'-'.$range[1].' of '.$total"
        />
        <p class="text-sm text-ink-muted" data-testid="log">Page {{ request()->integer('page', 1) }}, {{ request()->integer('per_page', 10) }} per page</p>
    </section>

    <section class="space-y-2" aria-labelledby="pagination-small">
        <h2 id="pagination-small" class="text-sm font-semibold">Small, fewer items, and simple</h2>
        <x-ispa::pagination :model-value="6" param="small" :total="200" size="xs" show-less-items />
        <x-ispa::pagination :model-value="2" param="simple" :total="50" size="xs" simple />
    </section>
</div>
