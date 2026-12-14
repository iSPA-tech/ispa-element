{{--
  What it does: Vertical list of events in order, each with a coloured dot on a line.
  How to use it: slots default (`<x-ispa::timeline-item>`s). `mode="left"` is the only layout, so the prop is accepted and nothing reads it.
  Footprint: fluid.
  Vue twin: i-timeline.
--}}
@props(['mode' => 'left'])
<ol {{ $attributes->class('i-timeline m-0 list-none p-0') }}>
    {{ $slot }}
</ol>
