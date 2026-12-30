{{--
  The reason under the field of a picker, empty until the script refuses a text or a choice: `data-label-*` are the reasons, `data-cls-*` the classes of
  the line with and without one. `$message` is a reason that the server knows already.
--}}
@php
    use IspaTech\Element\Blade\Pickers;

    $message ??= '';
    $text = fn (string $key) => __('ispa-element::element.'.$key);
@endphp
<span id="{{ $id }}-error" class="{{ $message !== '' ? Pickers::ERROR : 'sr-only' }}" aria-live="polite" data-part="error"
    data-label-invalid="{{ $text($kind.'.invalid') }}" data-label-blocked="{{ $text('datepicker.blocked') }}" data-label-choose="{{ $text('datepicker.choose') }}" data-label-incomplete="{{ $text(($kind === 'timepicker' ? 'timepicker' : 'rangepicker').'.incomplete') }}" data-label-order="{{ $text('timepicker.end_before_start') }}"
    data-cls-on="{{ Pickers::ERROR }}" data-cls-off="sr-only">{{ $message }}</span>
