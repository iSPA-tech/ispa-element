{{--
  What it does: Line between sections, optionally with a short text in it, or a vertical line between inline items.
  How to use it: props type, orientation, dashed; slots default.
  Footprint: fluid.
  Vue twin: i-divider.
--}}
@props([
    'type' => 'horizontal',
    'orientation' => 'center',
    'dashed' => false,
])
@php
    // With text there is no `role="separator"`: what is inside a separator is not read out, and the text must be.
    // With text, the two lines are the pseudo-elements beside it: the side next to the text is short, the other takes the rest.
    $sides = [
        'left' => 'before:w-[5%] before:flex-none after:flex-1',
        'center' => 'before:flex-1 after:flex-1',
        'right' => 'before:flex-1 after:w-[5%] after:flex-none',
    ];
    $side = isset($sides[$orientation]) ? $orientation : 'center';
@endphp
@if ($type === 'vertical')
    <span {{ $attributes->class(['i-divider mx-2 inline-block h-[0.9em] border-l border-border align-middle', 'border-dashed' => $dashed]) }} role="separator" aria-orientation="vertical"></span>
@elseif ($slot->isNotEmpty())
    <div {{ $attributes->class([
        'i-divider my-4 flex items-center gap-4 text-base font-medium text-ink before:border-t before:border-border after:border-t after:border-border',
        $sides[$side],
        'border-dashed before:border-dashed after:border-dashed' => $dashed,
    ]) }} data-orientation="{{ $side }}">
        <span data-part="text">{{ $slot }}</span>
    </div>
@else
    <div {{ $attributes->class(['i-divider my-6 border-t border-border', 'border-dashed' => $dashed]) }} role="separator"></div>
@endif
