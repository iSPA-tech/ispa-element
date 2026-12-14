{{--
  What it does: One section of a collapse, with a header and content.
  How to use it: props key, header, forceRender; slots default, header (`<x-slot:header>`), extra (`<x-slot:extra>`). Put it inside
  `<x-ispa::collapse>`, which draws the section as a `<details>`: the panel itself draws nothing, so attributes on it have no element
  to land on. `key` is the panel's id, as on `a-collapse-panel`; without one the position is the key. `forceRender` is accepted and does
  nothing: the content of every panel is always in the page.
  Footprint: fluid.
  Vue twin: i-collapse-panel.
--}}
@props([
    'key' => null,
    'header' => '',
    'forceRender' => false,
])
{{-- A `header` slot arrives in the same variable as the prop; both print through e(), which leaves slot markup as it is. --}}
{!! \IspaTech\Element\Blade\Panels::marker('collapse', [
    'key' => $key,
    'header' => e($header),
    'extra' => isset($extra) && filled((string) $extra) ? e($extra) : null,
    'content' => (string) $slot,
]) !!}
