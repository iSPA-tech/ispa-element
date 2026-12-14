{{--
  What it does: One tab of a tabs element, with its label and its content.
  How to use it: props key, tab, disabled; slots default, tab (`<x-slot:tab>`). Put it inside `<x-ispa::tabs>`, which draws the tab and
  the panel: the tab-panel itself draws nothing, so attributes on it have no element to land on. `key` is the panel's id, as on
  `a-tab-pane`; without one the position is the key.
  Footprint: fluid.
  Vue twin: i-tab-panel.
--}}
@props([
    'key' => null,
    'tab' => '',
    'disabled' => false,
])
{{-- A `tab` slot arrives in the same variable as the prop; both print through e(), which leaves slot markup as it is. --}}
{!! \IspaTech\Element\Blade\Panels::marker('tab', [
    'key' => $key,
    'tab' => e($tab),
    'disabled' => filter_var($disabled, FILTER_VALIDATE_BOOLEAN) || $disabled === '',
    'content' => (string) $slot,
]) !!}
