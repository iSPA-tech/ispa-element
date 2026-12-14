{{--
  What it does: Heading over a run of options in a select.
  How to use it: props label; slots default (`<x-ispa::select-option>`s). Put it inside `<x-ispa::select>`, which draws the heading and the options:
  the group itself draws nothing, so attributes on it have no element to land on.
  Footprint: fluid.
  Vue twin: i-select-opt-group.
--}}
@props([
    'label' => '',
])
{!! \IspaTech\Element\Blade\Options::groupMarker((string) $label, (string) $slot) !!}
