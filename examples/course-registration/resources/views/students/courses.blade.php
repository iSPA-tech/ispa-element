{{-- The courses of a student that are not over, for the list. --}}
@forelse ($student->enrolments as $enrolment)
    <span class="block">{{ $enrolment->course->title }}@if ($enrolment->state === 'waiting') <span class="text-ink-muted">(waiting)</span>@endif</span>
@empty
    <span class="text-ink-muted">None</span>
@endforelse
