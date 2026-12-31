{{--
  What it does: A four-segment meter and a checklist that tell the visitor how strong the password they are typing is, without ever blocking the form.
  How to use it: props value, for (the id of the password input to follow), minLength, rules (ids of the rows to show), id (so the input can point aria-describedby at it); slots none; events none. Put it under the field; the meter follows the input through Alpine and is empty without JavaScript.
  Footprint: fluid, height about 28px for the label and the bar, then 20px for each rule.
  Vue twin: i-password-strength.
--}}
@props([
    'value' => '',
    'for' => '',
    'minLength' => 8,
    'rules' => ['length', 'lower', 'upper', 'number', 'symbol'],
    'id' => '',
])
@php
    $min = is_numeric($minLength) ? max(0, (int) $minLength) : 8;
    $known = ['length', 'lower', 'upper', 'number', 'symbol'];
    $shown = array_values(array_filter(is_array($rules) ? $rules : [], fn ($rule) => in_array($rule, $known, true)));
    $config = \IspaTech\Element\Blade\Js::from([
        'for' => (string) $for,
        'value' => (string) $value,
        'minLength' => $min,
        'levels' => [
            __('ispa-element::element.password_strength.weak'),
            __('ispa-element::element.password_strength.fair'),
            __('ispa-element::element.password_strength.good'),
            __('ispa-element::element.password_strength.strong'),
        ],
    ]);
    $words = [
        'length' => __('ispa-element::element.password_strength.length'),
        'lower' => __('ispa-element::element.password_strength.lower'),
        'upper' => __('ispa-element::element.password_strength.upper'),
        'number' => __('ispa-element::element.password_strength.number'),
        'symbol' => __('ispa-element::element.password_strength.symbol'),
    ];
    $fill = 'block size-full rounded-full opacity-0 transition-opacity duration-fast ease-standard motion-reduce:transition-none data-[tone=danger]:bg-danger data-[tone=danger]:opacity-100 data-[tone=success]:bg-success data-[tone=success]:opacity-100 data-[tone=warning]:bg-warning data-[tone=warning]:opacity-100';
@endphp
<div {{ $attributes->class('i-password-strength grid gap-2 text-sm') }} @if ($id !== '') id="{{ $id }}" @endif data-level="0" x-data="ispaPasswordStrength({{ $config }})" x-bind:data-level="level">
    <div class="flex items-center justify-between gap-2">
        <span class="text-ink-muted" data-part="label">{{ __('ispa-element::element.password_strength.label') }}</span>
        <span class="font-medium text-ink" aria-live="polite" data-part="level" x-text="word"></span>
    </div>
    <div class="grid h-1.5 grid-cols-4 gap-1" aria-hidden="true" data-part="meter">
@foreach ([1, 2, 3, 4] as $n)
        <span class="overflow-hidden rounded-full bg-surface-sunken" data-part="segment"><span class="{{ $fill }}" data-tone="off" x-bind:data-tone="tone({{ $n }})" data-part="fill"></span></span>
@endforeach
    </div>
    <ul class="m-0 grid list-none gap-1 p-0" data-part="rules">
@foreach ($shown as $rule)
        <li class="group/rule flex items-center gap-2 text-ink-muted data-[met=true]:text-ink" data-rule="{{ $rule }}" data-met="false" x-bind:data-met="isMet('{{ $rule }}') ? 'true' : 'false'" data-part="rule">
            <svg class="size-4 shrink-0 text-ink-faint group-data-[met=true]/rule:hidden" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" data-part="rule-icon"><circle cx="8" cy="8" r="2" /></svg>
            <svg class="hidden size-4 shrink-0 text-success group-data-[met=true]/rule:block" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-part="rule-icon"><path d="M3.5 8.5l3 3 6-7" /></svg>
            <span>{{ str_replace('{n}', (string) $min, $words[$rule]) }}</span>
            <span class="sr-only group-data-[met=true]/rule:hidden">{{ __('ispa-element::element.password_strength.unmet') }}</span>
            <span class="sr-only hidden group-data-[met=true]/rule:inline">{{ __('ispa-element::element.password_strength.met') }}</span>
        </li>
@endforeach
    </ul>
</div>
