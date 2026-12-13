{{--
  What it does: Surface card that groups related content with a border, a soft shadow and even vertical spacing.
  How to use it: props none; slots default.
  Vue twin: i-box. `i-box` stays on the root as a hook for callers.
--}}
<div {{ $attributes->class('i-box bg-surface border border-border shadow-xs rounded-xl p-4 space-y-2.5 *:last:mb-0') }}>{{ $slot }}</div>
