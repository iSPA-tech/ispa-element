{{--
  The panel of the date picker and the range picker, closed: the calendar header with its translated labels, the places
  Alpine fills (the grid, the time columns), the presets, and the Today and OK buttons. The `data-cls-*` attributes are the
  classes Alpine puts on the cells it builds; they are written here so a Blade site's Tailwind finds them.
--}}
@php
    use IspaTech\Element\Blade\Pickers;
    $arrow = 'size-4';
    $svg = 'viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
@endphp
<div id="{{ $panelId }}" role="dialog" aria-label="{{ __('ispa-element::element.datepicker.calendar') }}" class="{{ Pickers::PANEL }}" data-part="panel" hidden
    data-label-previous-year="{{ __('ispa-element::element.datepicker.previous_year') }}" data-label-previous-decade="{{ __('ispa-element::element.datepicker.previous_decade') }}"
    data-label-next-year="{{ __('ispa-element::element.datepicker.next_year') }}" data-label-next-decade="{{ __('ispa-element::element.datepicker.next_decade') }}"
    data-label-hour="{{ __('ispa-element::element.timepicker.hour') }}" data-label-minute="{{ __('ispa-element::element.timepicker.minute') }}" data-label-second="{{ __('ispa-element::element.timepicker.second') }}" data-label-period="{{ __('ispa-element::element.timepicker.period') }}"
    {!! Pickers::classAttributes() !!}>
    <div class="flex flex-wrap gap-3">
        @if (count($presets))
            <div class="flex min-w-24 flex-col gap-1" role="group" aria-label="{{ __('ispa-element::element.datepicker.presets') }}" data-part="presets">
                @foreach ($presets as $i => $preset)
                    <button type="button" class="{{ Pickers::BUTTON }} text-left text-primary-ink hover:bg-primary-soft" data-part="preset" data-preset="{{ $i }}">{{ $preset['label'] }}</button>
                @endforeach
            </div>
        @endif
        <div class="flex flex-col">
            <div class="flex flex-wrap gap-3">
                <div class="@container w-[min(17rem,calc(100vw-3.5rem))]" data-part="calendar">
                    <div class="mb-2 flex flex-wrap items-center justify-between gap-1">
                        <span class="flex">
                            <button type="button" tabindex="-1" class="{{ Pickers::HEAD }} @max-[16rem]:hidden" aria-label="{{ __('ispa-element::element.datepicker.previous_year') }}" data-part="prev-year"><svg class="{{ $arrow }}" {!! $svg !!}><path d="M10 5l-5 5 5 5M15 5l-5 5 5 5" /></svg></button>
                            <button type="button" tabindex="-1" class="{{ Pickers::HEAD }}" aria-label="{{ __('ispa-element::element.datepicker.previous_month') }}" data-part="prev-month"><svg class="{{ $arrow }}" {!! $svg !!}><path d="M12 5l-5 5 5 5" /></svg></button>
                        </span>
                        <span id="{{ $panelId }}-head" class="flex min-w-0 flex-1 basis-32 items-center justify-center @max-[16rem]:order-last @max-[16rem]:basis-full" aria-live="polite" data-part="head">
                            <button type="button" class="{{ Pickers::LABEL }}" aria-label="{{ __('ispa-element::element.datepicker.choose_month') }}" data-part="month"></button>
                            <button type="button" class="{{ Pickers::LABEL }}" aria-label="{{ __('ispa-element::element.datepicker.choose_year') }}" data-part="year"></button>
                            <span class="px-2 py-1 text-sm font-semibold text-ink" data-part="decade" hidden></span>
                        </span>
                        <span class="flex">
                            <button type="button" tabindex="-1" class="{{ Pickers::HEAD }}" aria-label="{{ __('ispa-element::element.datepicker.next_month') }}" data-part="next-month"><svg class="{{ $arrow }}" {!! $svg !!}><path d="M8 5l5 5-5 5" /></svg></button>
                            <button type="button" tabindex="-1" class="{{ Pickers::HEAD }} @max-[16rem]:hidden" aria-label="{{ __('ispa-element::element.datepicker.next_year') }}" data-part="next-year"><svg class="{{ $arrow }}" {!! $svg !!}><path d="M5 5l5 5-5 5M10 5l5 5-5 5" /></svg></button>
                        </span>
                    </div>
                    <div role="grid" aria-labelledby="{{ $panelId }}-head" data-part="grid"></div>
                </div>
                @if ($time)
                    <div class="flex gap-1" data-part="time"></div>
                @endif
            </div>
            @if ($today || $time)
                <div class="mt-2 flex items-center justify-between border-t border-border pt-2" data-part="footer">
                    @if ($today)
                        <button type="button" class="{{ Pickers::BUTTON }} text-primary-ink hover:bg-primary-soft" data-part="today">{{ $time ? __('ispa-element::element.timepicker.now') : __('ispa-element::element.datepicker.today') }}</button>
                    @else
                        <span></span>
                    @endif
                    @if ($time)
                        <button type="button" class="{{ Pickers::BUTTON }} bg-primary text-on-primary hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50" data-part="ok">{{ __('ispa-element::element.datepicker.ok') }}</button>
                    @endif
                </div>
            @endif
        </div>
    </div>
</div>
