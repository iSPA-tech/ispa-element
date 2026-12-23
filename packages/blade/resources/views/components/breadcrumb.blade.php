{{--
  What it does: Trail of links from the home page to the current page, with the optional BreadcrumbList structured data for search engines.
  How to use it: props items, separator, jsonLd, baseUrl, label; slots none; events none. `items` is a list of `['label' => ..., 'href' => ...]`.
  Footprint: fluid, height 20px a line; wraps to more lines on a narrow screen, never scrolls sideways.
  Vue twin: i-breadcrumb.
--}}
@props([
    'items' => [],
    'separator' => 'chevron',
    'jsonLd' => false,
    'baseUrl' => '',
    'label' => '',
])
@php
    // A list of arrays, models or plain texts. An unsafe address is dropped, so the crumb is text.
    $crumbs = collect(is_iterable($items) ? $items : [])
        ->map(fn ($item) => is_scalar($item) ? ['label' => (string) $item] : (\IspaTech\Element\Blade\Support::rows([$item])[0] ?? []))
        ->map(fn ($item) => ['label' => (string) ($item['label'] ?? ''), 'href' => \IspaTech\Element\Blade\Support::safeHref($item['href'] ?? null)])
        ->values();
    $last = $crumbs->count() - 1;
    $data = [
        '@context' => 'https://schema.org',
        '@type' => 'BreadcrumbList',
        'itemListElement' => $crumbs->map(function ($crumb, $i) use ($baseUrl) {
            $entry = ['@type' => 'ListItem', 'position' => $i + 1, 'name' => $crumb['label']];
            if ($crumb['href'] !== null) {
                // An address with its own origin is complete already.
                $entry['item'] = preg_match('/^(?:[a-z][a-z\d+.-]*:|\/\/)/i', $crumb['href']) ? $crumb['href'] : $baseUrl.$crumb['href'];
            }

            return $entry;
        })->all(),
    ];
@endphp
<nav {{ $attributes->class('i-breadcrumb text-sm text-ink-muted') }} aria-label="{{ $label ?: __('ispa-element::element.breadcrumb.label') }}">
    <ol class="flex flex-wrap items-center gap-x-2 gap-y-1">
        @foreach ($crumbs as $i => $crumb)
            @php($text = $i === $last || $crumb['href'] === null)
            <li class="flex min-w-0 items-center gap-x-2">
                @if ($text)
                    <span class="max-w-[16rem] truncate font-medium text-ink" @if ($i === $last) aria-current="page" @endif title="{{ $crumb['label'] }}">{{ $crumb['label'] }}</span>
                @else
                    <a href="{{ $crumb['href'] }}" class="max-w-[16rem] truncate rounded-sm hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus" title="{{ $crumb['label'] }}">{{ $crumb['label'] }}</a>
                @endif
                @if ($i < $last)
                    <span class="shrink-0 text-ink-faint" data-part="separator" aria-hidden="true">
                        @if ($separator === 'slash')/@else<svg class="size-4" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" clip-rule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" /></svg>@endif
                    </span>
                @endif
            </li>
        @endforeach
    </ol>
    @if ($jsonLd)
        <script type="application/ld+json">{!! json_encode($data, JSON_HEX_TAG | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) !!}</script>
    @endif
</nav>
