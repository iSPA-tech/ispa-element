{{-- A full bar would turn green by itself, as if something were done; `stroke-color` keeps it in the colour of the others.
  How full a course is: in words first, the bar is for the quick look down a list. --}}
@props(['course'])
@php
    $free = $course->free();
    // A free chair in a course that is over, or not open yet, is no answer to a caller.
    $word = ['finished' => 'Over', 'draft' => 'Not open yet'][$course->status] ?? ($free === 0 ? 'Full' : "{$free} free");
@endphp
<div {{ $attributes->class('min-w-28') }}>
    <p class="flex items-baseline justify-between gap-2 text-sm tabular-nums">
        <span class="font-semibold">{{ $word }}</span>
        <span class="text-ink-muted">{{ $course->confirmed_count }} of {{ $course->capacity }}</span>
    </p>
    <x-ispa::progress class="mt-1" size="small" :show-info="false" stroke-color="primary" :percent="round(100 * $course->confirmed_count / $course->capacity)" :aria-label="'Seats taken in '.$course->title" />
</div>
