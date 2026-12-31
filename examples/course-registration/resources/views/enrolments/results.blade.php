{{-- The answer of the student search. `data-message` is read out by the dialog. Also included in the dialog with the one student who is chosen already. --}}
@php
    $chosen ??= null;
@endphp
<div data-message="{{ $students->isEmpty() ? 'No student fits “'.$question.'”.' : ($chosen ? '' : $students->count().' '.Str::plural('student', $students->count()).($students->count() === 7 ? ' shown, type more to narrow it down' : '').'.') }}">
    @if ($students->isEmpty())
        <x-ispa::button class="mt-2" :href="route('students.create', ['course' => $course->id, 'name' => $question])">Add a new student</x-ispa::button>
    @else
        <div role="radiogroup" aria-label="Students" class="mt-2 divide-y divide-border rounded-lg border border-border">
            @foreach ($students as $student)
                @php
                    $state = $chosen ? null : $student->enrolments->first()?->state;
                    $taken = $state !== null && $state !== 'cancelled';
                @endphp
                <x-ispa::radio name="student_id" :value="$student->id" class="me-0! flex! px-3 py-2 not-has-disabled:hover:bg-surface-hover" :disabled="$taken" :checked="$chosen?->is($student) ?? false" :autofocus="$chosen?->is($student) ?? false">
                    <span class="block font-medium">{{ $student->name }}</span>
                    <span class="block text-ink-muted">{{ $student->contact ? $student->contact.', ' : '' }}{{ $student->phone }}@if ($taken). {{ $state === 'confirmed' ? 'Has a seat already' : 'On the waiting list already' }}@endif</span>
                </x-ispa::radio>
            @endforeach
        </div>
    @endif
</div>
