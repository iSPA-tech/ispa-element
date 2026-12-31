{{-- The dialog that puts a student on this course. The search asks the server, see resources/js/app.js. --}}
@php
    use IspaTech\Element\Blade\Support;

    $refused = Support::refused('enrol');
    // Somebody waits already, or the course is full: a new caller goes to the end of the line, unless the secretary says otherwise.
    $place = $free > 0 && $waiting->isEmpty() ? 'confirmed' : 'waiting';
@endphp
<x-ispa::modal id="enrol" title="Enrol a student" :open="$refused || $chosen" opener="enrol-button" ok-form="enrol-form" ok-text="Enrol">
    <p class="mb-4 text-sm text-ink-muted">{{ $course->title }}, {{ $course->when() }}</p>
    <x-ispa::form id="enrol-form" method="post" :action="route('courses.enrol', $course)" form-key="enrol" layout="vertical" novalidate send-once
        x-data="studentSearch({{ Illuminate\Support\Js::from(route('courses.students', $course)) }})">
        <x-ispa::form-item name="student_id" label="Student" required html-for="student-search">
            @php($field = Support::field('student_id'))
            <x-ispa::input id="student-search" placeholder="Name, parent or telephone" autocomplete="off" :status="$field['invalid'] ? 'error' : ''" :aria-describedby="$field['describedby']" :autofocus="! $chosen"
                x-on:input="typed()" x-on:input.debounce.250ms="search($el.value)" x-on:keydown.enter="if (! $event.isComposing) { $event.preventDefault(); first() }" x-on:keydown.down.prevent="first()" />
            <p role="status" class="mt-2 text-sm text-ink-muted" x-text="state === 'loading' ? 'Searching…' : message"></p>
            <div x-cloak x-show="state === 'failed'" class="mt-2">
                <x-ispa::alert variant="danger" message="The search did not answer.">
                    <x-slot:action><x-ispa::button x-on:click="search(document.getElementById('student-search').value)">Try again</x-ispa::button></x-slot:action>
                </x-ispa::alert>
            </div>
            <div x-ref="results">
                @if ($chosen)
                    @include('enrolments.results', ['students' => collect([$chosen]), 'question' => ''])
                @endif
            </div>
        </x-ispa::form-item>
        <x-ispa::form-item name="state" label="Place" required class="mb-0!">
            <x-ispa::radio-group name="state" option-type="card" :cols="2" aria-label="Place" :model-value="$place" :options="[
                ['value' => 'confirmed', 'label' => 'A seat', 'description' => $free > 0 ? $free.' of '.$course->capacity.' free' : 'All '.$course->capacity.' are taken', 'disabled' => $free === 0],
                ['value' => 'waiting', 'label' => 'Waiting list', 'description' => $waiting->isEmpty() ? 'Nobody is waiting' : $waiting->count().' '.Str::plural('person', $waiting->count()).' before'],
            ]" />
        </x-ispa::form-item>
    </x-ispa::form>
</x-ispa::modal>
