{{-- The dialog that puts a student on this course. The search asks the server. --}}
@php
    $refused = IspaTech\Element\Blade\Support::refused('enrol');
    // Somebody waits already, or the course is full: a new caller goes to the end of the line, unless the secretary says otherwise.
    $place = $free > 0 && $waiting->isEmpty() ? 'confirmed' : 'waiting';
@endphp
<x-ispa::modal id="enrol" title="Enrol a student" :open="$refused || $chosen" opener="enrol-button" ok-form="enrol-form" ok-text="Enrol">
    <p class="mb-4 text-sm text-ink-muted">{{ $course->title }}, {{ $course->when() }}</p>
    <x-ispa::form id="enrol-form" method="post" :action="route('courses.enrol', $course)" form-key="enrol" layout="vertical" novalidate send-once x-data="{ asked: '' }" x-on:search="asked = $event.detail || asked">
        <x-ispa::form-item name="student_id" label="Student" required>
            <x-ispa::select name="student_id" placeholder="Name, parent or telephone" allow-clear autofocus
                :remote="route('courses.students', $course)" :remote-map="['description' => 'description']" :model-value="$chosen?->id"
                :options="fn (array $ids) => App\Models\Student::whereKey($ids)->get()->map->option()" />
            <x-slot:extra><a class="underline" href="{{ route('students.create', ['course' => $course->id]) }}" x-bind:href="`{{ route('students.create', ['course' => $course->id]) }}&name=${encodeURIComponent(asked)}`">Add a new student</a></x-slot:extra>
        </x-ispa::form-item>
        <x-ispa::form-item name="state" label="Place" required class="mb-0!">
            <x-ispa::radio-group name="state" option-type="card" :cols="2" aria-label="Place" :model-value="$place" :options="[
                ['value' => 'confirmed', 'label' => 'A seat', 'description' => $free > 0 ? $free.' of '.$course->capacity.' free' : 'All '.$course->capacity.' are taken', 'disabled' => $free === 0],
                ['value' => 'waiting', 'label' => 'Waiting list', 'description' => $waiting->isEmpty() ? 'Nobody is waiting' : $waiting->count().' '.Str::plural('person', $waiting->count()).' before'],
            ]" />
        </x-ispa::form-item>
    </x-ispa::form>
</x-ispa::modal>
