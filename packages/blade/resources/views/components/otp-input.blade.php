{{--
  What it does: One field for a verification code, drawn as separate boxes, that accepts typing, pasting and autofill.
  How to use it: props modelValue (the code), length, kind (numeric or alphanumeric), masked, disabled, invalid, autofocus, name, label. The page listens for `ispa-otp-complete` (detail.value) on the root. The real code is the value of the one input, posted under `name`.
  Footprint: fixed, 44px boxes (40px under 360px); six boxes fit in 320px.
  Vue twin: i-otp-input.
--}}
@props([
    'modelValue' => '',
    'length' => 6,
    'kind' => 'numeric',
    'masked' => false,
    'disabled' => false,
    'invalid' => false,
    'autofocus' => false,
    'name' => '',
    'label' => '',
])
@php
    use IspaTech\Element\Blade\Support;

    $size = is_numeric($length) ? max(0, (int) $length) : 0;
    $mode = $kind === 'alphanumeric' ? 'alphanumeric' : 'numeric';
    $allowed = $mode === 'alphanumeric' ? '/[^A-Za-z0-9]/' : '/[^0-9]/';
    $clean = preg_replace($allowed, '', (string) $modelValue) ?? '';
    $clean = substr($mode === 'alphanumeric' ? strtoupper($clean) : $clean, 0, $size);
    $field = $label !== '' ? $label : __('ispa-element::element.otp_input.label');
    $describedby = collect([$attributes->get('aria-describedby'), Support::field($name === '' ? null : $name)['describedby']])->filter()->implode(' ');
    $config = \IspaTech\Element\Blade\Js::from(['length' => $size, 'kind' => $mode, 'masked' => (bool) $masked]);
    $cell = 'grid size-11 place-items-center rounded-lg bg-surface text-lg font-semibold text-ink tabular-nums inset-ring inset-ring-border-strong data-[active=true]:inset-ring-2 data-[active=true]:inset-ring-focus max-[360px]:size-10 expressive:transition-shadow expressive:duration-fast';
@endphp
<div {{ $attributes->except('aria-describedby')->class('i-otp-input group relative inline-flex gap-2') }} @if ($invalid) data-invalid="true" @endif @if ($disabled) data-disabled="true" @endif x-data="ispaOtp({{ $config }})" {{ \IspaTech\Element\Blade\Support::beside($attributes, ['x-on:click' => '$el.querySelector(\'input\').focus()']) }}>
@for ($i = 0; $i < $size; $i++)
    <div data-part="cell" aria-hidden="true" class="{{ $cell }}{{ $invalid ? ' inset-ring-danger' : '' }}{{ $disabled ? ' bg-surface-sunken text-ink-faint' : '' }}">{{ isset($clean[$i]) ? ($masked ? '•' : $clean[$i]) : '' }}</div>
@endfor
    <input type="text" class="absolute inset-0 size-full bg-transparent rounded-lg text-transparent caret-transparent outline-0 selection:bg-transparent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus disabled:cursor-not-allowed" autocomplete="one-time-code" autocapitalize="off" spellcheck="false" inputmode="{{ $mode === 'numeric' ? 'numeric' : 'text' }}" maxlength="{{ $size }}" @if ($name !== '') name="{{ $name }}" @endif aria-label="{{ $field }}" @if ($invalid) aria-invalid="true" @endif @if ($describedby !== '') aria-describedby="{{ $describedby }}" @endif @disabled($disabled) @if ($autofocus) autofocus @endif value="{{ $clean }}" x-on:input="onInput($event)" x-on:paste="onPaste($event)" x-on:focus="onFocus()" x-on:blur="onBlur()" x-on:click.stop="onFocus()">
</div>
