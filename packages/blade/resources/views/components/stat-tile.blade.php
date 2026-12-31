{{--
  What it does: Dashboard figure with a sentence-case label, a value with a muted unit, and an optional trend pill, meter and badge.
  How to use it: props label, description, as, value, delta, previous, reverse, format, fractionDigits, currency, compact, to, suffix, meter, badge, tone, loading, valueTone; slots description.
  Vue twin: i-stat-tile. Not here: the small chart (`spark`, `sparkSlot`), which needs the chart component.
  `to` is a plain link target. Neutral by default; colour appears only when the figure needs attention.
--}}
@props([
    'label' => '',
    'description' => '',
    'as' => '',
    'value' => 0,
    'delta' => null,
    'previous' => null,
    'reverse' => false,
    'format' => 'number',
    'fractionDigits' => 0,
    'currency' => 'VND',
    'compact' => true,
    'to' => null,
    'suffix' => '',
    'meter' => null,
    'badge' => '',
    'tone' => 'default',
    'loading' => false,
    'valueTone' => '',
])
@php
    $format = in_array($format, ['number', 'currency', 'percent'], true) ? $format : 'number';
    $stat = \IspaTech\Element\Blade\Support::stat(compact('value', 'delta', 'previous', 'reverse', 'format', 'fractionDigits', 'currency', 'compact', 'meter'));
    $href = \IspaTech\Element\Blade\Support::safeHref($to);
    // Clickable without a target: a native button, so keyboard users can activate it.
    $isButton = ! $href && $as === 'button';
    $tag = $href ? 'a' : ($isButton ? 'button' : 'div');

    // A zero keeps the ink colour and never shows the attention dot: pages often derive the tone from a
    // threshold that a 0 also matches.
    $valueTones = ['success' => 'text-success-ink', 'warning' => 'text-warning-ink', 'danger' => 'text-danger-ink'];
    $valueToneClass = $stat['zero'] ? '' : ($valueTones[$valueTone] ?? '');
    $dotClass = $stat['zero'] ? '' : (['warning' => 'bg-warning-mark', 'danger' => 'bg-danger-mark'][$tone] ?? '');
    $badgeClass = [
        'success' => 'bg-success-soft text-success-ink',
        'warning' => 'bg-warning-soft text-warning-ink',
        'danger' => 'bg-danger-soft text-danger-ink',
        'info' => 'bg-info-soft text-info-ink',
    ][$tone] ?? 'bg-surface-sunken text-ink-muted';
    $meterClass = ['warning' => 'bg-warning-mark', 'danger' => 'bg-danger-mark'][$tone] ?? 'bg-primary-mark';
    $deltaClass = [
        'neutral' => 'bg-surface-sunken text-ink-muted delta-flat',
        'good' => 'bg-success-soft text-success-ink delta-up',
        'bad' => 'bg-danger-soft text-danger-ink delta-down',
    ][$stat['deltaClass']];
    $deltaIcon = $stat['deltaIcon'] ? \IspaTech\Element\Blade\Support::icon($stat['deltaIcon']) : null;
    // `$description` is the prop (text) or the `description` slot (markup).
    $hasDescription = filled((string) $description);
@endphp
<{{ $tag }} {{ $attributes->class([
    'i-stat-tile flex min-w-0 flex-col gap-1.5 bg-surface p-3.5 no-underline',
    'rounded-lg border border-border',
    'hover:bg-surface-hover transition-colors' => $href || $isButton,
    'w-full text-left cursor-pointer' => $isButton,
])->merge(['href' => $href, 'type' => $isButton ? 'button' : null, 'data-tone' => $tone, 'data-testid' => 'stat-tile']) }}>
    {{-- Label: sentence case, up to two lines; a dot only when the value needs attention (warning/danger). --}}
    <div class="flex min-w-0 items-start gap-1.5">
        @if ($dotClass)
            <span class="mt-[7px] size-1.5 shrink-0 rounded-full {{ $dotClass }}" data-testid="stat-tile-dot"></span>
        @endif
        <span class="line-clamp-2 text-[13px] leading-5 text-ink-muted" title="{{ $label }}">{{ $label }}</span>
    </div>
    @if ($loading)
        <div data-testid="stat-tile-skeleton" aria-busy="true">
            {{-- motion-reduce: an endless pulse never settles under the tokens clamp; the block is static there. --}}
            <div class="h-7 w-20 rounded-sm bg-surface-sunken animate-pulse motion-reduce:animate-none"></div>
        </div>
    @else
        <div class="flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
            <span class="tabular-nums" @if ($stat['full']) title="{{ $stat['full'] }}" @endif data-testid="stat-tile-value">@if ($stat['before'])<span class="mr-0.5 text-sm font-medium text-ink-muted">{{ $stat['unit'] }}</span>@endif<span class="text-2xl font-semibold leading-tight {{ $valueToneClass ?: 'text-ink' }}">{{ $stat['main'] }}</span>@if ($stat['unit'] !== '' && ! $stat['before'])<span class="ml-0.5 text-sm font-medium text-ink-muted">{{ $stat['unit'] }}</span>@endif</span>
            @if (filled($suffix))
                <span class="text-sm font-medium text-ink-faint tabular-nums" data-testid="stat-tile-suffix">{{ $suffix }}</span>
            @endif
            @if ($stat['delta'] !== null)
                <span class="inline-flex items-center gap-0.5 rounded-sm px-1 py-px text-xs font-medium tabular-nums {{ $deltaClass }}" data-testid="stat-tile-delta">
                    @if ($deltaIcon)
                        <svg class="cms-icon size-3 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="{{ $deltaIcon }}" /></svg>
                    @endif
                    {{ $stat['deltaText'] }}
                </span>
            @endif
        </div>
        @if ($stat['meter'] !== null)
            <div class="h-1 overflow-hidden rounded-full bg-border" data-testid="stat-tile-meter">
                <span class="block h-full rounded-full {{ $meterClass }}" style="width: {{ $stat['meter'] }}%"></span>
            </div>
        @endif
        @if (filled($badge))
            <span class="self-start rounded-full px-2 py-px text-xs font-medium {{ $badgeClass }}" data-testid="stat-tile-badge">{{ $badge }}</span>
        @endif
    @endif
    @if ($hasDescription)
        <div class="text-xs leading-5 text-ink-faint" data-testid="stat-tile-description">{{ $description }}</div>
    @endif
</{{ $tag }}>
