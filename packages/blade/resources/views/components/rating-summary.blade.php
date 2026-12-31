{{--
  What it does: The average score, the number of reviews and a bar for each star level, optionally acting as a filter.
  How to use it: props average, count, distribution (counts by star, e.g. [5 => 70, 4 => 20]), max, filterable, modelValue, jsonLd, itemReviewed (['name' => ..., 'type' => ...]), locale. With filterable the rows are buttons; the page listens for `ispa-rating-filter` (detail.value is the star or null) and filters its own list.
  Footprint: fluid, min width 240px, height about 200px.
  Vue twin: i-rating-summary.
--}}
@props([
    'average' => 0,
    'count' => 0,
    'distribution' => [],
    'max' => 5,
    'filterable' => false,
    'modelValue' => null,
    'jsonLd' => false,
    'itemReviewed' => null,
    'locale' => '',
])
@php
    use IspaTech\Element\Blade\Support;

    $finite = fn ($n) => is_numeric($n) && is_finite((float) $n) ? 0 + $n : 0;
    $total = max(0, $finite($count));
    $best = max(1, (int) $finite($max) ?: 5);
    $mean = min($best, max(0, $finite($average)));
    $tag = $locale !== '' ? $locale : Support::locale();
    $dist = is_array($distribution) ? $distribution : [];
    $rows = collect([5, 4, 3, 2, 1])->map(function ($star) use ($dist, $finite, $total) {
        $n = max(0, $finite($dist[$star] ?? 0));
        $share = $total > 0 ? min(1, max(0, $n / $total)) : 0;

        return ['star' => $star, 'n' => $n, 'pct' => round($share, 4)];
    });
    $picked = is_numeric($modelValue) ? (int) $modelValue : null;
    $reviewsLabel = $total == 1 ? __('ispa-element::element.rating_summary.review') : __('ispa-element::element.rating_summary.reviews');
    $name = is_array($itemReviewed) ? ($itemReviewed['name'] ?? '') : '';
    $data = ($jsonLd && $name !== '' && $total > 0) ? [
        '@context' => 'https://schema.org',
        '@type' => $itemReviewed['type'] ?? 'Product',
        'name' => $name,
        'aggregateRating' => ['@type' => 'AggregateRating', 'ratingValue' => round($mean, 1), 'reviewCount' => $total, 'bestRating' => $best, 'worstRating' => 1],
    ] : null;
    $config = \IspaTech\Element\Blade\Js::from(['value' => $picked]);
    $tagName = $filterable ? 'button' : 'div';
@endphp
<div {{ $attributes->class('i-rating-summary grid min-w-60 gap-4 text-ink') }} @if ($filterable) x-data="ispaRatingSummary({{ $config }})" @endif>
    <div class="flex flex-wrap items-center gap-x-4 gap-y-1">
        <p class="m-0 text-4xl font-semibold tabular-nums" data-part="average">{{ Support::formatNumber($mean, ['minimumFractionDigits' => 1, 'maximumFractionDigits' => 1], $tag) }}</p>
        <div class="grid gap-1">
            <div data-part="stars"><x-ispa::rate :model-value="$mean" :count="$best" :allow-half="true" :disabled="true" /></div>
            <p class="m-0 text-sm text-ink-muted" data-part="count">{{ str_replace('{count}', Support::formatNumber($total, [], $tag), $reviewsLabel) }}</p>
        </div>
    </div>
    <ul class="m-0 grid list-none gap-1 p-0">
@foreach ($rows as $row)
        <li>
            <{{ $tagName }} @if ($filterable) type="button" aria-pressed="{{ $picked === $row['star'] ? 'true' : 'false' }}" x-on:click="pick({{ $row['star'] }})" x-bind:aria-pressed="selected === {{ $row['star'] }} ? 'true' : 'false'" @endif class="grid w-full grid-cols-[4.5rem_minmax(0,1fr)_3rem] items-center gap-3 rounded-md px-1 py-0.5 text-start text-sm{{ $filterable ? ' cursor-pointer hover:bg-surface-hover aria-pressed:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus' : '' }}" data-part="row">
                <span class="text-ink-muted" data-part="label">{{ str_replace('{n}', Support::formatNumber($row['star'], [], $tag), $row['star'] === 1 ? __('ispa-element::element.rating_summary.star') : __('ispa-element::element.rating_summary.stars')) }}</span>
                <span class="block h-2 overflow-hidden rounded-full bg-surface-sunken" data-part="track" aria-hidden="true">
                    <span class="block h-full origin-left rtl:origin-right scale-x-(--pct) rounded-full bg-amber-400 expressive:transition-transform expressive:duration-slower expressive:ease-smooth" style="--pct: {{ $row['pct'] }}" data-part="fill"></span>
                </span>
                <span class="text-end tabular-nums text-ink-muted" data-part="row-count">{{ Support::formatNumber($row['n'], [], $tag) }}</span>
            </{{ $tagName }}>
        </li>
@endforeach
    </ul>
@if ($data)
    <script type="application/ld+json">{!! json_encode($data, JSON_HEX_TAG | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) !!}</script>
@endif
</div>
