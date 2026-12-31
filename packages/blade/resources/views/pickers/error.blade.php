{{--
  The reason under the field of a picker, empty until the script refuses a text or a choice: `data-label-*` are the reasons, `data-cls-*` the classes of
  the line with and without one. `$message` is a reason that the server knows already.
  A Blade site's Tailwind reads the views and not `src`, so the classes of `Pickers` for a refused text are written here too:
  basis-full pt-1.5 text-xs text-danger-ink data-noted:h-auto data-noted:flex-wrap has-[[aria-invalid=true]]:inset-ring-danger
  group-data-noted/picker:h-6 group-data-noted/picker:h-7 group-data-noted/picker:h-8 group-data-noted/picker:h-9 group-data-noted/picker:h-10
--}}
@php
    use IspaTech\Element\Blade\Pickers;

    $message ??= '';
    $text = fn (string $key) => __('ispa-element::element.'.$key);
@endphp
<span id="{{ $id }}-error" class="{{ $message !== '' ? Pickers::ERROR : 'sr-only' }}" aria-live="polite" data-part="error"
    data-label-invalid="{{ $text($kind.'.invalid') }}" data-label-blocked="{{ $text('datepicker.blocked') }}" data-label-choose="{{ $text('datepicker.choose') }}" data-label-incomplete="{{ $text(($kind === 'timepicker' ? 'timepicker' : 'rangepicker').'.incomplete') }}" data-label-order="{{ $text('timepicker.end_before_start') }}"
    data-cls-on="{{ Pickers::ERROR }}" data-cls-off="sr-only">{{ $message }}</span>
