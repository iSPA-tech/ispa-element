{{--
  The panel of the time picker and the time range picker, closed: the place Alpine builds the hour, minute and second
  columns in, and the Now and OK buttons. `data-label-*` are the column names, `data-cls-*` the classes of the options.
--}}
@php use IspaTech\Element\Blade\Pickers; @endphp
<div id="{{ $panelId }}" role="dialog" aria-label="{{ $label }}" class="{{ Pickers::PANEL }}" data-part="panel" hidden
    data-label-hour="{{ __('ispa-element::element.timepicker.hour') }}" data-label-minute="{{ __('ispa-element::element.timepicker.minute') }}" data-label-second="{{ __('ispa-element::element.timepicker.second') }}" data-label-period="{{ __('ispa-element::element.timepicker.period') }}"
    {!! Pickers::classAttributes() !!}>
    <div class="flex flex-col">
        <div class="flex gap-1" data-part="time"></div>
        <div class="mt-2 flex items-center {{ $now ? 'justify-between' : 'justify-end' }} border-t border-border pt-2" data-part="footer">
            @if ($now)
                <button type="button" class="{{ Pickers::BUTTON }} text-primary-ink hover:bg-primary-soft" data-part="now">{{ __('ispa-element::element.timepicker.now') }}</button>
            @endif
            <button type="button" class="{{ Pickers::BUTTON }} bg-primary text-on-primary hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50" data-part="ok">{{ __('ispa-element::element.datepicker.ok') }}</button>
        </div>
    </div>
</div>
