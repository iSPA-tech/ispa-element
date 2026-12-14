{{--
  What it does: Menu or other panel that opens beside an element on hover, click or right click.
  How to use it: props modelValue, trigger, placement, disabled; slots default (the trigger), overlay (`<x-slot:overlay>`,
  a `<x-ispa::menu>`). Alpine (`ispaDropdown`) opens it on hover, click, right click and Enter, Space or ArrowDown on the
  trigger, closes it on Escape (focus back on the trigger), on a press outside, on Tab and on a click on an item, and
  dispatches `open-change` (detail: the state); `x-model` on the tag binds the state.
  Where the panel lives: in the component, right after the trigger, never moved to the body. A panel in the body is hidden
  behind an open modal `<dialog>` (the dialog is in the top layer, above every z-index); a panel that stays inside the
  dialog is drawn with it, above its backdrop, and a fixed panel is still placed against the viewport.
  Without Alpine the panel stays closed (`hidden`, in the DOM); open from the server with `:model-value="true"`.
  Deviations from the Vue twin: the root is an `inline-flex` element around the trigger and the panel (attributes land
  on it, not on the panel), and the panel carries the dropdown look (padding 4px, radius 8px, shadow) that Vue puts on the menu.
  Footprint: fixed, min-width the trigger, at most as wide as its content needs.
  Vue twin: i-dropdown.
--}}
@props([
    'modelValue' => null,
    'trigger' => ['hover'],
    'placement' => 'bottomLeft',
    'disabled' => false,
])
@php
    $open = $modelValue === true;
    $id = \IspaTech\Element\Blade\Support::id('dropdown');
    $config = json_encode(['open' => $open, 'trigger' => \IspaTech\Element\Blade\Menus::names($trigger), 'placement' => (string) $placement, 'disabled' => \IspaTech\Element\Blade\Menus::on($disabled)]);
@endphp
<div {{ $attributes->class('i-dropdown inline-flex')->merge(['x-data' => "ispaDropdown({$config})", 'x-modelable' => 'open']) }}>
    <span class="contents" data-part="trigger">{{ $slot }}</span>
    <div
        id="{{ $id }}"
        class="fixed top-0 left-0 z-2100 w-max animate-fade-in rounded-lg bg-surface p-1 text-sm text-ink shadow-lg inset-ring inset-ring-border outline-none expressive:animate-pop-in expressive:[animation-duration:160ms] expressive:data-[placement^=top]:origin-bottom expressive:data-[placement^=bottom]:origin-top expressive:data-[placement^=left]:origin-right expressive:data-[placement^=right]:origin-left depth:bg-glass depth:backdrop-blur-md depth:inset-ring-glass-line depth:shadow-lift"
        data-part="panel"
        @if (! $open) hidden @endif
    >{{ $overlay ?? '' }}</div>
</div>
