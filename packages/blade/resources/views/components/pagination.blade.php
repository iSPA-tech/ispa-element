{{--
  What it does: Page numbers with previous and next buttons, an optional page size select and an optional total text.
  How to use it: props modelValue, pageSize, total, size, showSizeChanger, pageSizeOptions, keepOnResize, showLessItems, simple, showTotal, disabled, param, sizeParam.
  It draws links to the same page with `?page=N` (other query params kept) and works with no JavaScript. The current page is the
  `model-value`, else the `page` param of the request (`param` renames it); `page-size` is the size the page is cut in, and the size
  select posts a GET form under `size-param` (default `per_page`), the other params riding along as hidden inputs. A new size goes to
  page 1: the address then has no page. `keep-on-resize="item"` goes to the page of the first item on screen instead, `"page"` keeps the number
  of the page while it exists; both never go past the last page, and without JavaScript they go to page 1 too.
  `show-total` is a closure `fn ($total, $range) => ...` or a string with `:from`, `:to` and `:total`. `simple` posts the typed page in a GET form.
  Footprint: fluid, height 32px base, 24px xs (32px on a touch device).
  Vue twin: i-pagination.
--}}
@props([
    'modelValue' => null,
    'pageSize' => 10,
    'total' => 0,
    'size' => 'base',
    'showSizeChanger' => null,
    'pageSizeOptions' => ['10', '20', '50', '100'],
    'keepOnResize' => null,
    'showLessItems' => false,
    'simple' => false,
    'showTotal' => null,
    'disabled' => false,
    'param' => 'page',
    'sizeParam' => 'per_page',
])
@php
    use IspaTech\Element\Blade\Panels;

    $size = $size === 'xs' ? 'xs' : 'base';
    $perPage = max(1, (int) $pageSize);
    $total = max(0, (int) $total);
    $pages = $total > 0 ? intdiv($total - 1, $perPage) + 1 : 0;
    $current = min(max(1, (int) ($modelValue ?? request()->integer($param, 1))), max(1, $pages));
    $window = Panels::pageWindow($current, $pages, (bool) $showLessItems);
    $jump = $showLessItems ? 3 : 5;
    $changer = $showSizeChanger ?? $total > 50;
    $sizeOptions = array_map('intval', (array) $pageSizeOptions);
    if (! in_array($perPage, $sizeOptions, true)) {
        $sizeOptions[] = $perPage;
    }
    sort($sizeOptions);
    $perPageLabel = __('ispa-element::element.pagination.per_page');
    $sizeOptions = array_map(fn (int $value) => ['label' => $value.' '.$perPageLabel, 'value' => (string) $value], $sizeOptions);

    $range = [$total === 0 ? 0 : ($current - 1) * $perPage + 1, min($current * $perPage, $total)];
    $totalText = $showTotal === null ? null : (is_callable($showTotal) && ! is_string($showTotal)
        ? (string) $showTotal($total, $range)
        : strtr((string) $showTotal, [':from' => $range[0], ':to' => $range[1], ':total' => $total]));

    $hasPrev = $current > 1 && ! $disabled;
    $hasNext = $current < $pages && ! $disabled;
    $href = fn (int $page) => request()->url().Panels::query([$param => max(1, min($page, max(1, $pages)))]);
    $t = fn (string $key, array $replace = []) => __('ispa-element::element.'.$key, $replace);

    // The page to go to for each size on offer. The server knows the total, so the browser only looks its size up.
    $pageOfSize = in_array($keepOnResize, ['item', 'page'], true)
        ? collect($sizeOptions)->mapWithKeys(fn (array $option) => [$option['value'] => Panels::pageAfterResize($current, $perPage, (int) $option['value'], $total, $keepOnResize)])->all()
        : null;

    // Literal class names, so the Tailwind scanner finds them.
    $item = $size === 'xs' ? 'h-6 min-w-6 pointer-coarse:h-8 pointer-coarse:min-w-8' : 'h-8 min-w-8';
    $box = 'inline-flex shrink-0 items-center justify-center rounded-md px-1 text-sm leading-none no-underline transition-colors duration-fast ease-standard motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus '.$item;
    $pageClass = fn (bool $active) => $box.' '.($active ? 'bg-surface text-primary-ink inset-ring inset-ring-primary-mark' : 'text-ink hover:bg-surface-hover').' '.($disabled ? 'cursor-not-allowed' : 'cursor-pointer');
    $stepClass = fn (bool $enabled) => $box.' '.($enabled ? 'cursor-pointer text-ink hover:bg-surface-hover' : 'cursor-not-allowed text-ink-faint');
    $jumpLabel = fn (string $way) => $t('pagination.'.$way.($showLessItems ? '3' : '5'));
@endphp
<nav {{ $attributes->class('i-pagination text-sm text-ink')->merge(['aria-label' => $t('pagination.label')]) }}>
    <ul class="m-0 flex list-none flex-wrap items-center gap-2 p-0">
        @if ($totalText !== null)
            <li data-part="total">{{ $totalText }}</li>
        @endif
        <li>
            @if ($hasPrev)
                <a href="{{ $href($current - 1) }}" data-part="prev" class="{{ $stepClass(true) }}" title="{{ $t('pagination.prev') }}" aria-label="{{ $t('pagination.prev') }}"><svg class="size-3" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6" /></svg></a>
            @else
                <span role="link" data-part="prev" class="{{ $stepClass(false) }}" aria-disabled="true" title="{{ $t('pagination.prev') }}" aria-label="{{ $t('pagination.prev') }}"><svg class="size-3" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6" /></svg></span>
            @endif
        </li>
        @if ($simple)
            <li class="inline-flex items-center gap-2" data-part="simple">
                <form method="get" action="{{ request()->url() }}" class="m-0 inline-flex">
                    @foreach (Panels::hiddenFields([$param]) as [$name, $value])
                        <input type="hidden" name="{{ $name }}" value="{{ $value }}">
                    @endforeach
                    <input
                        type="text"
                        inputmode="numeric"
                        name="{{ $param }}"
                        value="{{ $current }}"
                        size="3"
                        aria-label="{{ $t('pagination.label') }}"
                        @disabled($disabled)
                        class="{{ \IspaTech\Element\Blade\Support::NATIVE_CONTROL_RESET }} {{ $item }} w-12 rounded-md bg-surface px-[11px] text-center text-sm text-ink inset-ring inset-ring-border-strong focus:inset-ring-primary disabled:cursor-not-allowed disabled:bg-surface-sunken"
                    >
                </form>
                <span>/ {{ $pages }}</span>
            </li>
        @elseif ($pages === 0)
            <li><span role="link" data-part="item" data-page="1" aria-disabled="true" class="{{ $pageClass(false) }} cursor-not-allowed text-ink-faint">1</span></li>
        @else
            @foreach ($window as $slot)
                <li>
                    @if ($slot === 'prev' || $slot === 'next')
                        @php($way = $slot)
                        @if ($disabled)
                            <span role="link" data-part="jump-{{ $way }}" class="{{ $stepClass(false) }}" aria-disabled="true" title="{{ $jumpLabel($way) }}" aria-label="{{ $jumpLabel($way) }}">•••</span>
                        @else
                            <a href="{{ $href($way === 'prev' ? $current - $jump : $current + $jump) }}" data-part="jump-{{ $way }}" class="{{ $stepClass(true) }}" title="{{ $jumpLabel($way) }}" aria-label="{{ $jumpLabel($way) }}">•••</a>
                        @endif
                    @elseif ($disabled)
                        <span role="link" data-part="item" data-page="{{ $slot }}" class="{{ $pageClass($slot === $current) }}" aria-disabled="true" @if ($slot === $current) aria-current="page" @endif>{{ $slot }}</span>
                    @else
                        <a href="{{ $href($slot) }}" data-part="item" data-page="{{ $slot }}" class="{{ $pageClass($slot === $current) }}" title="{{ $slot }}" aria-label="{{ $t('pagination.page', ['page' => $slot]) }}" @if ($slot === $current) aria-current="page" @endif>{{ $slot }}</a>
                    @endif
                </li>
            @endforeach
        @endif
        <li>
            @if ($hasNext)
                <a href="{{ $href($current + 1) }}" data-part="next" class="{{ $stepClass(true) }}" title="{{ $t('pagination.next') }}" aria-label="{{ $t('pagination.next') }}"><svg class="size-3" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7.5 4 6 6-6 6" /></svg></a>
            @else
                <span role="link" data-part="next" class="{{ $stepClass(false) }}" aria-disabled="true" title="{{ $t('pagination.next') }}" aria-label="{{ $t('pagination.next') }}"><svg class="size-3" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7.5 4 6 6-6 6" /></svg></span>
            @endif
        </li>
        @if ($changer)
            <li data-part="size-changer">
                {{-- A GET form: the size posts under `size-param`, the other params ride along, and the page only with `keepOnResize`. Alpine submits on change; with no JavaScript the button inside <noscript> does. --}}
                <form method="get" action="{{ request()->url() }}" class="m-0 inline-flex items-center gap-2" x-data x-on:change="@if ($pageOfSize)$refs.page.value = {{ \Illuminate\Support\Js::from($pageOfSize) }}[new FormData($el).get({{ \Illuminate\Support\Js::from($sizeParam) }})] ?? 1; @endif$el.requestSubmit()">
                    @if ($pageOfSize)
                        <input type="hidden" name="{{ $param }}" value="1" x-ref="page">
                    @endif
                    @foreach (Panels::hiddenFields([$sizeParam, $param]) as [$name, $value])
                        <input type="hidden" name="{{ $name }}" value="{{ $value }}">
                    @endforeach
                    <x-ispa::select :class="$size === 'xs' ? 'w-28 pointer-coarse:min-h-8' : 'w-28'" :name="$sizeParam" :value="(string) $perPage" :options="$sizeOptions" :size="$size" :disabled="$disabled" :aria-label="$t('pagination.page_size')" />
                    <noscript><button type="submit" class="{{ $stepClass(! $disabled) }} px-2">{{ __('ispa-element::element.confirm.ok') }}</button></noscript>
                </form>
            </li>
        @endif
    </ul>
</nav>
