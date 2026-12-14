{{--
  What it does: One option of a select.
  How to use it: props value, label, disabled; slots default (the content of the option). Put it inside `<x-ispa::select>` or
  `<x-ispa::select-opt-group>`, which draws the list: the option itself draws nothing, so attributes on it have no element to land on.
  Footprint: fluid.
  Vue twin: i-select-option.
--}}
@props([
    'value' => null,
    'label' => null,
    'disabled' => false,
])
@php
    $html = trim((string) $slot);
    $text = trim(html_entity_decode(strip_tags($html), ENT_QUOTES));
    // The label is the prop, else the text of the content, else the value: the same order as i-select-option.
    $plain = filled((string) $label) ? (string) $label : ($text !== '' ? $text : (string) $value);
@endphp
{!! \IspaTech\Element\Blade\Options::optionMarker((string) $value, $plain, ! in_array($disabled, [false, null, 'false', 0, '0'], true), $html !== '' && $html !== e($plain) ? $html : null) !!}
