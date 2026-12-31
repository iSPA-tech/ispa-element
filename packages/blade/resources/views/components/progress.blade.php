{{--
  What it does: How far a task has come, as a line or a ring, with the percentage beside it.
  How to use it: props percent, type, status, show-info, size, stroke-color. Name it with `aria-label`; without one it is called "Progress".
  Footprint: fluid, 8px line, 6px small line, 120px circle, 80px small circle.
  Vue twin: i-progress.
--}}
@props([
    'percent' => 0,
    'type' => 'line',
    'status' => 'normal',
    'showInfo' => true,
    'size' => 'default',
    'strokeColor' => '',
])
@php
    $tones = [
        'primary' => ['bar' => 'bg-primary-mark', 'ring' => 'stroke-primary-mark'],
        'success' => ['bar' => 'bg-success-mark', 'ring' => 'stroke-success-mark'],
        'warning' => ['bar' => 'bg-warning-mark', 'ring' => 'stroke-warning-mark'],
        'danger' => ['bar' => 'bg-danger-mark', 'ring' => 'stroke-danger-mark'],
        'info' => ['bar' => 'bg-info-mark', 'ring' => 'stroke-info-mark'],
    ];
    $value = min(100, max(0, is_numeric($percent) ? (float) $percent : 0));
    $tone = $tones[$strokeColor] ?? match (true) {
        $status === 'exception' => $tones['danger'],
        $status === 'success' || $value >= 100 => $tones['success'],
        default => $tones['primary'],
    };
    $label = round($value).'%';
    // The line's fill is as wide as the track and slides back by the part not done, so a change animates `translate`,
    // never `width` (expressive layer rule). The track clips it; RTL slides the other way.
    $gap = (100 - $value).'%';
    $name = $attributes->has('aria-label') || $attributes->has('aria-labelledby') ? null : __('ispa-element::element.progress.label');
    $radius = 46;
    $circumference = 2 * M_PI * $radius;
    $aria = ['role' => 'progressbar', 'aria-valuenow' => (string) round($value), 'aria-valuemin' => '0', 'aria-valuemax' => '100', 'aria-label' => $name];
    // Only a missing name goes: `array_filter` alone would drop the "0" of an empty bar too.
    $aria = array_filter($aria, fn ($value) => $value !== null);
@endphp
@if ($type === 'circle')
    <div {{ $attributes->class(['i-progress relative inline-grid place-items-center', $size === 'small' ? 'size-20' : 'size-30'])->merge($aria) }}>
        <svg class="size-full -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
            <circle class="fill-none stroke-border" cx="50" cy="50" r="{{ $radius }}" stroke-width="8" data-part="track" />
            <circle class="fill-none transition-[stroke-dashoffset] duration-slow ease-smooth motion-reduce:transition-none {{ $tone['ring'] }}" cx="50" cy="50" r="{{ $radius }}" stroke-width="8" stroke-linecap="round" stroke-dasharray="{{ $circumference }}" style="stroke-dashoffset: {{ $circumference * (1 - $value / 100) }}" data-part="bar" />
        </svg>
        @if ($showInfo)
            <span class="absolute font-medium text-ink tabular-nums {{ $size === 'small' ? 'text-sm' : 'text-xl' }}" data-part="info">{{ $label }}</span>
        @endif
    </div>
@else
    <div {{ $attributes->class('i-progress flex items-center gap-2')->merge($aria) }}>
        <div class="min-w-0 flex-1 overflow-hidden rounded-full bg-border forced-colors:border forced-colors:border-[CanvasText] {{ $size === 'small' ? 'h-1.5' : 'h-2' }}" data-part="track">
            <div class="h-full w-full rounded-full -translate-x-(--gap) rtl:translate-x-(--gap) transition-[translate] duration-slow ease-smooth motion-reduce:transition-none forced-colors:bg-[Highlight] {{ $tone['bar'] }}" style="--gap: {{ $gap }}" data-part="bar"></div>
        </div>
        @if ($showInfo)
            <span class="w-10 shrink-0 text-right text-sm text-ink-muted tabular-nums" data-part="info">{{ $label }}</span>
        @endif
    </div>
@endif
