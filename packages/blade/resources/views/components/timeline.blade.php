{{--
  What it does: Vertical list of events in order, each with a coloured dot on a line.
  How to use it: props mode, progress; slots default (`<x-ispa::timeline-item>`s). `mode="left"` is the only layout, so the prop is accepted and nothing reads it.
  With `progress` the line fills and the items light up as the page is read (Alpine `ispaTimeline`, under the expressive motion switch and not under
  reduced motion). The markup is always lit and full, so without the switch, under reduced motion and without JavaScript nothing is hidden.
  A timeline without `progress` inside an item of one with it needs `:progress="false"`, because Blade hands the setting down to every item below.
  Footprint: fluid.
  Vue twin: i-timeline.
--}}
@props(['mode' => 'left', 'progress' => false])
{{-- The role is written out: Safari drops the list role of a list without markers. --}}
<ol {{ $attributes->class('i-timeline m-0 list-none p-0')->merge(['role' => 'list'] + ($progress ? ['x-data' => 'ispaTimeline'] : [])) }}>
    {{ $slot }}
</ol>
