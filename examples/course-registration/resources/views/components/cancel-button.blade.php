{{-- Ends an enrolment after a question. `label` names the button for the ear: the word alone stands in many rows. `next` is who waits for the seat. --}}
@props(['enrolment', 'student', 'course', 'next' => null])
@php
    $seat = $enrolment->state === 'confirmed';
    $question = [
        'title' => $seat ? "Cancel the seat of {$student->name}?" : "Take {$student->name} off the waiting list?",
        'content' => $course->title.'.'.($seat && $next ? " {$next->student->name} is next on the waiting list." : ''),
        'okText' => $seat ? 'Cancel the seat' : 'Take off the list',
        'cancelText' => $seat ? 'Keep the seat' : 'Keep on the list',
        'danger' => true,
    ];
@endphp
<x-ispa::form method="put" :action="route('enrolments.cancel', $enrolment)" {{ $attributes->class('inline') }} send-once x-data="{ question: {{ Illuminate\Support\Js::from($question) }} }">
    <x-ispa::button variant="text" native-type="submit" :aria-label="($seat ? 'Cancel the seat of ' : 'Take off the waiting list: ').$student->name"
        x-on:click.prevent="$ispaConfirm(question).then((yes) => yes && $root.requestSubmit())">{{ $seat ? 'Cancel' : 'Take off' }}</x-ispa::button>
</x-ispa::form>
