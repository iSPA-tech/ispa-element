{{--
  What it does: Panel that lists what needs the operator, one row per item with a count, a label and a link to where it is handled.
  How to use it: props items, max. An item is `['key' =>, 'route' =>, 'query' =>, 'count' =>, 'label' =>, 'description' =>, 'action' =>, 'tone' =>, 'primary' =>]`.
  `route` is a Laravel route name or a URL; `href` also works. Rows with a count of zero are left out and the panel is not rendered when nothing is left.
  Footprint: fluid.
  Vue twin: i-attention-strip.
--}}
@props([
    'items' => [],
    'max' => 6,
])
@php
    $inWords = fn (string $key) => ucfirst(trim(preg_replace('/[_.\-]+/', ' ', $key)));
    $weight = fn ($item) => ($item['count'] ?? 0) === true ? 1 : (float) ($item['count'] ?? 0);
    $tone = fn ($item) => ($item['tone'] ?? null) === 'danger' ? 'danger' : 'warning';
    $rows = collect($items)
        ->map(fn ($item) => is_array($item) ? $item : ['key' => (string) $item, 'count' => 0])
        ->filter(fn ($item) => $weight($item) > 0)
        ->values()
        ->map(fn ($item, $index) => [$item, $index])
        ->sort(fn ($a, $b) => [(int) ($tone($b[0]) === 'danger'), $weight($b[0]), $b[1] * -1] <=> [(int) ($tone($a[0]) === 'danger'), $weight($a[0]), $a[1] * -1])
        ->take($max)
        ->map(fn ($pair) => $pair[0])
        ->values();
    $link = function (array $item): ?string {
        $target = $item['href'] ?? $item['route'] ?? null;
        if (! is_string($target) || $target === '') {
            return null;
        }
        $query = (array) ($item['query'] ?? []);
        $url = \Illuminate\Support\Facades\Route::has($target) ? route($target, $query) : $target;
        if ($query && ! \Illuminate\Support\Facades\Route::has($target)) {
            $url .= (str_contains($url, '?') ? '&' : '?').http_build_query($query);
        }

        return \IspaTech\Element\Blade\Support::safeHref($url);
    };
    $titleId = \IspaTech\Element\Blade\Support::id('attention');
@endphp
@if ($rows->isNotEmpty())
    <section {{ $attributes->class('i-attention-strip overflow-hidden rounded-xl border border-border bg-surface') }} aria-labelledby="{{ $titleId }}" data-testid="attention-panel">
        <header class="flex items-center gap-2 border-b border-border px-4 py-2.5 text-sm font-semibold text-ink">
            <span id="{{ $titleId }}">{{ __('ispa-element::element.attention.title') }}</span>
            <span class="rounded-full bg-warning-soft px-2 text-xs font-medium tabular-nums text-warning-ink">{{ $rows->count() }}</span>
        </header>
        <div role="list" class="divide-y divide-border">
            @foreach ($rows as $item)
                @php($href = $link($item))
                <div role="listitem" class="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3" data-tone="{{ $tone($item) }}">
                    <span class="grid h-7 min-w-7 place-items-center rounded-lg px-1.5 text-sm font-semibold tabular-nums {{ $tone($item) === 'danger' ? 'bg-danger-soft text-danger-ink' : 'bg-warning-soft text-warning-ink' }}" data-testid="attention-count">{{ ($item['count'] ?? 0) === true ? '!' : $item['count'] }}</span>
                    <div class="min-w-0">
                        <div class="text-sm font-medium text-ink">{{ $item['label'] ?? $inWords((string) ($item['key'] ?? '')) }}</div>
                        @if (filled($item['description'] ?? null))
                            <div class="mt-0.5 text-xs leading-5 text-ink-muted">{{ $item['description'] }}</div>
                        @endif
                    </div>
                    <a @if ($href) href="{{ $href }}" @endif class="inline-flex h-7 items-center whitespace-nowrap rounded-md px-2.5 text-xs font-semibold no-underline {{ ! empty($item['primary']) ? 'bg-primary text-on-primary hover:bg-primary-hover' : 'border border-border-strong bg-surface text-ink hover:bg-surface-hover' }}" data-testid="attention-action">{{ $item['action'] ?? __('ispa-element::element.attention.open') }}</a>
                </div>
            @endforeach
        </div>
    </section>
@endif
