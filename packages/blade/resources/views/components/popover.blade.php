{{--
  What it does: Panel with a title and content that opens beside an element on hover, click or focus.
  How to use it: props modelValue, title, placement, trigger, overlayClassName, overlayStyle, overlayInnerStyle; slots default
  (the trigger), title, content (`<x-slot:content>`). Alpine (`ispaPopover`) opens and closes it, keeps it open while the
  pointer or the focus is inside, closes it on Escape (focus back on the trigger) and on a press outside, and dispatches
  `open-change`; `x-model` on the tag binds the state.
  Where the panel lives: in the component, never in the body, so it also works inside a modal `<dialog>` (see dropdown).
  Without Alpine it stays closed (`hidden`, in the DOM); `:model-value="true"` renders it open.
  Deviation from the Vue twin: the root is an `inline-flex` element around the trigger and the panel (attributes land on it).
  `overlayStyle` and `overlayInnerStyle` are one inline style with `!important`, as in Vue.
  Footprint: fixed, min-width 177px when it has a title; padding 12px, radius 8px.
  Vue twin: i-popover.
--}}
@props([
    'modelValue' => null,
    'title' => '',
    'placement' => 'top',
    'trigger' => 'hover',
    'overlayClassName' => '',
    'overlayStyle' => null,
    'overlayInnerStyle' => null,
])
@php
    $hasTitle = filled((string) $title);
    $open = $modelValue === true;
    $id = \IspaTech\Element\Blade\Support::id('popover');
    $style = \IspaTech\Element\Blade\Menus::important(array_merge(is_array($overlayStyle) ? $overlayStyle : [], is_array($overlayInnerStyle) ? $overlayInnerStyle : []));
    $config = json_encode(['open' => $open, 'trigger' => \IspaTech\Element\Blade\Menus::names($trigger), 'placement' => (string) $placement, 'offset' => 8, 'describe' => false, 'haspopup' => 'dialog']);
@endphp
<div {{ $attributes->class('i-popover inline-flex')->merge(['x-data' => "ispaPopover({$config})", 'x-modelable' => 'open']) }}>
    <span class="contents" data-part="trigger">{{ $slot }}</span>
    <div
        id="{{ $id }}"
        role="dialog"
        @if ($hasTitle) aria-labelledby="{{ $id }}-title" @endif
        class="fixed top-0 left-0 z-2100 w-max max-w-[min(90vw,32rem)] animate-fade-in rounded-lg bg-surface p-3 text-sm text-ink shadow-lg inset-ring inset-ring-border expressive:animate-pop-in expressive:[animation-duration:160ms] expressive:data-[placement^=top]:origin-bottom expressive:data-[placement^=bottom]:origin-top expressive:data-[placement^=left]:origin-right expressive:data-[placement^=right]:origin-left depth:bg-glass depth:backdrop-blur-md depth:inset-ring-glass-line depth:shadow-lift {{ $overlayClassName }}"
        @if ($style !== '') style="{{ $style }}" @endif
        data-part="panel"
        @if (! $open) hidden @endif
    >
        @if ($hasTitle)
            <div id="{{ $id }}-title" class="mb-2 min-w-[177px] text-sm font-semibold text-ink" data-part="title">{{ $title }}</div>
        @endif
        <div data-part="content">{{ $content ?? '' }}</div>
    </div>
</div>
