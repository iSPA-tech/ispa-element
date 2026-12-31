{{-- Who did what and when. `about` is what the page is not about: the name of the student or the title of the course. --}}
@props(['events', 'about'])
<x-ispa::timeline {{ $attributes }}>
    @foreach ($events as $event)
        <x-ispa::timeline-item :color="['confirmed' => 'success', 'waiting' => 'warning', 'cancelled' => 'gray'][$event->state]">
            <p>{{ $about($event) }}: {{ ['confirmed' => 'got a seat', 'waiting' => 'went on the waiting list', 'cancelled' => 'cancelled'][$event->state] }}</p>
            <p class="text-xs text-ink-muted"><time datetime="{{ $event->created_at->toIso8601String() }}">{{ $event->created_at->format('j M Y, H:i') }}</time>, {{ $event->by }}</p>
        </x-ispa::timeline-item>
    @endforeach
</x-ispa::timeline>
