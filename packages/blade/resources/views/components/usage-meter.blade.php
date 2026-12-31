{{--
  What it does: One bar split into labelled parts that shows how much of a limit is used, with a legend and a plain-words warning when the limit is near or reached.
  How to use it: props segments (a list of ['label' => ..., 'value' => ..., 'color' => ...?]), max, unit, warnAt, label, locale; slots none; events none.
  Footprint: fluid, height about 24px for the title row, 8px for the track, then the legend and the status line.
  Vue twin: i-usage-meter.
--}}
@props([
    'segments' => [],
    'max' => 100,
    'unit' => '',
    'warnAt' => 0.8,
    'label' => '',
    'locale' => '',
])
@php
    use IspaTech\Element\Blade\Support;

    $colors = [
        'primary' => 'bg-primary-mark',
        'info' => 'bg-info-mark',
        'success' => 'bg-success-mark',
        'warning' => 'bg-warning-mark',
        'danger' => 'bg-danger-mark',
        'neutral' => 'bg-border-strong',
    ];
    $number = function ($n) {
        return is_numeric($n) && is_finite((float) $n) ? 0 + $n : 0;
    };
    $parts = collect(is_array($segments) ? $segments : [])
        ->filter(fn ($segment) => is_array($segment))
        ->map(fn ($segment) => [
            'label' => (string) ($segment['label'] ?? ''),
            'value' => max(0, $number($segment['value'] ?? 0)),
            'color' => isset($segment['color']) && isset($colors[$segment['color']]) ? $segment['color'] : '',
        ])
        ->values();
    $total = $parts->sum('value');
    $limit = max(0, $number($max));
    $warn = is_numeric($warnAt) && is_finite((float) $warnAt) ? min(1, max(0, (float) $warnAt)) : 0.8;
    // Past the limit (or with no limit) the shares are taken from the total, so the bar never runs past 100%.
    $base = max($limit, $total);
    $state = match (true) {
        $total <= 0 => 'normal',
        $limit <= 0 || $total >= $limit => 'danger',
        $total / $limit >= $warn => 'warning',
        default => 'normal',
    };
    $fallback = $state === 'danger' ? 'danger' : ($state === 'warning' ? 'warning' : 'primary');
    $tag = $locale !== '' ? $locale : Support::locale();
    $suffix = $unit !== '' ? ' '.$unit : '';
    $format = fn ($n) => Support::formatNumber($n, [], $tag).$suffix;
    $used = str_replace(['{used}', '{max}'], [$format($total), $format($limit)], __('ispa-element::element.usage_meter.used'));
    $note = $state === 'danger' ? __('ispa-element::element.usage_meter.full') : ($state === 'warning' ? __('ispa-element::element.usage_meter.warning') : '');
    $bars = $parts->map(fn ($part) => $part + [
        'width' => ($base > 0 ? round($part['value'] / $base * 100, 2) : 0).'%',
        'tone' => $colors[$part['color'] !== '' ? $part['color'] : $fallback],
        'shown' => $format($part['value']),
    ]);
    $id = Support::id('usage-meter');
    $titleId = $id.'-title';
    $usedId = $id.'-used';
@endphp
<div {{ $attributes->class('i-usage-meter grid gap-2 text-sm text-ink') }} data-state="{{ $state }}">
    <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
@if ($label !== '')
        <span id="{{ $titleId }}" class="font-medium" data-part="label">{{ $label }}</span>
@endif
        <span id="{{ $usedId }}" class="text-ink-muted tabular-nums" data-part="used">{{ $used }}</span>
    </div>
    <div class="flex h-2 gap-px overflow-hidden rounded-full bg-surface-sunken" role="meter" aria-valuemin="0" aria-valuemax="{{ $limit }}" aria-valuenow="{{ min($total, $limit) }}" aria-valuetext="{{ $note !== '' ? $used.'. '.$note : $used }}" aria-labelledby="{{ $label !== '' ? $titleId : $usedId }}" data-part="track">
@foreach ($bars as $bar)
        <span class="block h-full shrink-0 origin-left rtl:origin-right expressive:animate-grow-x {{ $bar['tone'] }}" style="width: {{ $bar['width'] }}" data-part="segment"></span>
@endforeach
    </div>
@if ($bars->isNotEmpty())
    <ul class="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0" data-part="legend">
@foreach ($bars as $bar)
        <li class="flex items-center gap-1.5" data-part="legend-item">
            <span class="size-2.5 shrink-0 rounded-full {{ $bar['tone'] }}" data-part="swatch" aria-hidden="true"></span>
            <span class="text-ink-muted" data-part="legend-label">{{ $bar['label'] }}</span>
            <span class="tabular-nums" data-part="legend-value">{{ $bar['shown'] }}</span>
        </li>
@endforeach
    </ul>
@endif
@if ($note !== '')
    <p class="m-0 flex items-center gap-1.5 font-medium {{ $state === 'danger' ? 'text-danger-ink' : 'text-warning-ink' }}" data-part="status">
@if ($state === 'danger')
        <svg class="size-4 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" data-part="status-icon"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z" clip-rule="evenodd" /></svg>
@else
        <svg class="size-4 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" data-part="status-icon"><path fill-rule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clip-rule="evenodd" /></svg>
@endif
        <span>{{ $note }}</span>
    </p>
@endif
</div>
