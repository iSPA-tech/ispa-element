{{--
  What it does: The time left until a date, in days, hours, minutes and seconds, ticking every second, with the date written below for visitors without JavaScript.
  How to use it: props to, units, label, showDate, locale, look; slots none; events ispa-countdown-finish (raised on the root by the script). `to` is an ISO 8601 date with an offset, epoch ms or a DateTimeInterface; anything else throws. The server writes `--` in every box and never the time left, so a cached page stays correct.
  Footprint: fluid, height the number boxes plus their unit words, and one line for the date; the same in the ended state.
  Vue twin: i-countdown.
--}}
@props([
    'to' => null,
    'units' => ['days', 'hours', 'minutes', 'seconds'],
    'label' => '',
    'showDate' => true,
    'locale' => '',
    'look' => 'default',
])
@php
    $target = null;
    if ($to instanceof \DateTimeInterface) {
        $target = \Illuminate\Support\Carbon::instance($to);
    } elseif (is_int($to) || is_float($to)) {
        $target = \Illuminate\Support\Carbon::createFromTimestampMs((int) $to);
    } elseif (is_string($to) && preg_match('/^\s*\d+\s*$/', $to)) {
        // A plain attribute arrives as text: digits are epoch ms.
        $target = \Illuminate\Support\Carbon::createFromTimestampMs((int) $to);
    } elseif (is_string($to) && preg_match('/^\s*\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?\s*(Z|[+-]\d{2}(:?\d{2})?)?)?\s*$/i', $to)) {
        try {
            $target = \Illuminate\Support\Carbon::parse($to);
        } catch (\Throwable) {
            $target = null;
        }
    }
    throw_if($target === null, \InvalidArgumentException::class, 'countdown needs `to`: an ISO 8601 date with an offset, epoch ms or a DateTimeInterface.');
    $listed = array_values(array_filter(['days', 'hours', 'minutes', 'seconds'], fn ($u) => in_array($u, (array) $units, true)));
    $name = $label !== '' ? $label : __('ispa-element::element.countdown.label');
    $tag = $locale !== '' ? $locale : str_replace('_', '-', app()->getLocale());
    $config = \IspaTech\Element\Blade\Js::from(['to' => (int) $target->getPreciseTimestamp(3), 'units' => $listed, 'locale' => $tag]);
    $words = ['days' => __('ispa-element::element.countdown.days'), 'hours' => __('ispa-element::element.countdown.hours'), 'minutes' => __('ispa-element::element.countdown.minutes'), 'seconds' => __('ispa-element::element.countdown.seconds')];
    $labels = ['left' => __('ispa-element::element.countdown.left')];
@endphp
<div {{ $attributes->class('i-countdown') }} role="timer" aria-label="{{ $name }}" data-state="running" data-look="{{ $look }}" x-data="ispaCountdown({{ $config }})" data-labels="{{ json_encode($labels, JSON_UNESCAPED_UNICODE) }}" x-bind:data-state="ended ? 'ended' : 'running'">
    <div class="relative">
        <div class="flex flex-wrap gap-2 data-[ended=true]:invisible" aria-hidden="true" x-bind:data-ended="ended">
@foreach ($listed as $unit)
            <div class="flex flex-col items-center gap-1" data-part="unit">
@if ($look === 'flip')
                <span class="relative flex h-16 min-w-14 items-center justify-center overflow-hidden rounded-lg bg-surface-sunken px-2 text-3xl font-semibold tabular-nums text-ink inset-ring inset-ring-border before:absolute before:inset-x-0 before:top-1/2 before:h-px before:bg-border" data-part="value">
                    <span x-show="parts === null">--</span>
                    <template x-for="(digit, i) in shown('{{ $unit }}').split('')" x-bind:key="i + digit"><span class="relative inline-block expressive:animate-flip" data-part="digit" x-text="digit"></span></template>
                </span>
@else
                <span class="grid h-14 min-w-14 place-items-center overflow-hidden rounded-lg bg-surface-sunken px-2 text-2xl font-semibold tabular-nums text-ink inset-ring inset-ring-border" data-part="value">
                    <span x-show="parts === null">--</span>
                    <template x-for="v in [shown('{{ $unit }}')]" x-bind:key="v"><span class="expressive:animate-count" x-text="v"></span></template>
                </span>
@endif
                <span class="text-xs text-ink-muted" data-part="unit-label">{{ $words[$unit] }}</span>
            </div>
@endforeach
        </div>
        <p class="absolute inset-0 flex items-center text-lg font-semibold text-ink" data-part="ended" style="display: none" x-show="ended">{{ __('ispa-element::element.countdown.ended') }}</p>
    </div>
    <span class="sr-only" data-part="summary" x-text="spoken"></span>
@if ($showDate)
    <p class="mt-2 text-sm text-ink-muted" data-part="date"><time datetime="{{ $target->copy()->utc()->format('Y-m-d\TH:i:s.v\Z') }}">{{ $target->copy()->locale(app()->getLocale())->translatedFormat('j M Y, H:i P') }}</time></p>
@endif
</div>
