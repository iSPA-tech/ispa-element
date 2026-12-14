{{--
  What it does: One label and value pair of a descriptions list.
  How to use it: props label, span; slots default, label (`<x-slot:label>`). Put it inside `<x-ispa::descriptions>`, which draws the
  pair in its own table or grid: the item itself draws nothing, so attributes on it have no element to land on.
  Footprint: fluid.
  Vue twin: i-descriptions-item.
--}}
@props([
    'label' => '',
    'span' => 1,
])
{{-- A span of 1 is the default, so it counts as not set: the last pair of a row still fills it. A `label` slot arrives in the same variable as the prop; both print through e(), which leaves slot markup as it is. --}}
{!! \IspaTech\Element\Blade\Support::pairMarker(filled((string) $label) ? e($label) : null, (int) $span > 1 ? (int) $span : null, (string) $slot) !!}
