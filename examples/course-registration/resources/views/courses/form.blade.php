@php
    $isNew = ! $course->exists;
    $statuses = [
        ['value' => 'draft', 'label' => 'Draft', 'description' => 'Still being planned. Takes nobody.'],
        ['value' => 'open', 'label' => 'Open', 'description' => 'Takes enrolments.'],
        ['value' => 'closed', 'label' => 'Closed', 'description' => 'No new enrolments. The waiting list still moves up.'],
        ['value' => 'finished', 'label' => 'Finished', 'description' => 'Over. Nothing can be changed any more.'],
    ];
    $finish = ['title' => 'Mark this course as finished?', 'content' => 'It is read-only from then on, and this cannot be undone.', 'okText' => 'Mark as finished', 'danger' => true];
    // The dates as the server or the refused form has them. The line under the fields follows them.
    $dates = ['first' => old('starts_on', $course->starts_on?->toDateString()), 'last' => old('ends_on', $course->ends_on?->toDateString())];
@endphp
<x-layout :title="$isNew ? 'New course' : 'Edit '.$course->title">
    <x-slot:above>
        <x-ispa::breadcrumb class="mb-2" :items="array_values(array_filter([['label' => 'Courses', 'href' => route('courses.index')], $isNew ? null : ['label' => $course->title, 'href' => route('courses.show', $course)], ['label' => $isNew ? 'New' : 'Edit']]))" />
    </x-slot:above>

    {{-- `novalidate`: the server checks, so that there is one set of rules and messages. --}}
    <x-ispa::form class="mt-4 max-w-2xl rounded-lg border border-border bg-surface p-4 sm:p-6" :method="$isNew ? 'post' : 'put'" :action="$isNew ? route('courses.store') : route('courses.update', $course)" layout="vertical" novalidate send-once error-summary
        x-data="courseDates({{ Illuminate\Support\Js::from($dates) }})">
        <x-ispa::form-item name="title" label="Title" required>
            <x-ispa::input name="title" :model-value="$course->title" autocomplete="off" required />
        </x-ispa::form-item>
        <div class="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
            <x-ispa::form-item name="teacher" label="Teacher" required class="mb-6!">
                <x-ispa::input name="teacher" :model-value="$course->teacher" autocomplete="off" required />
            </x-ispa::form-item>
            <x-ispa::form-item name="room" label="Room" required class="mb-6!">
                <x-ispa::select name="room" :model-value="$course->room" :options="config('centre.rooms')" placeholder="Choose a room" required />
            </x-ispa::form-item>
            <x-ispa::form-item name="starts_on" label="First date" required class="mb-6! sm:mb-2!">
                <x-ispa::date-picker name="starts_on" class="w-full" format="DD/MM/YYYY" value-format="YYYY-MM-DD" placeholder="DD/MM/YYYY" :model-value="$course->starts_on?->toDateString()" x-model="first" />
            </x-ispa::form-item>
            <x-ispa::form-item name="ends_on" label="Last date" required class="mb-2!">
                <x-ispa::date-picker name="ends_on" class="w-full" format="DD/MM/YYYY" value-format="YYYY-MM-DD" placeholder="DD/MM/YYYY" :model-value="$course->ends_on?->toDateString()" x-model="last" />
            </x-ispa::form-item>
            <p class="mb-6 text-sm text-ink-muted sm:col-span-2" aria-live="polite" x-text="summary()">A course meets once a week, on the weekday of its first date.</p>
            <x-ispa::form-item name="time" label="Time" required class="mb-6!" :help="$errors->first('time.0') ?: $errors->first('time.1') ?: $errors->first('time')" :validate-status="$errors->hasAny(['time', 'time.*']) ? 'error' : ''">
                <x-ispa::time-range-picker name="time" class="w-full" format="HH:mm" value-format="HH:mm" :minute-step="15" :auto-swap="false" :model-value="[$course->starts_at, $course->ends_at]" />
            </x-ispa::form-item>
            <x-ispa::form-item name="capacity" label="Seats" required class="mb-6!">
                {{-- No `min` or `max`: the field would correct a wrong number without a word, and the server says why. --}}
                <x-ispa::input-number name="capacity" class="w-full" :model-value="$course->capacity" />
            </x-ispa::form-item>
        </div>
        <x-ispa::form-item name="status" label="Status" required>
            <x-ispa::radio-group name="status" option-type="card" :cols="2" aria-label="Status" :model-value="$course->status" :options="$isNew ? array_slice($statuses, 0, 2) : $statuses" />
        </x-ispa::form-item>
        <div class="flex gap-2">
            {{-- Enter in a field presses this button too, so the question comes in every case. --}}
            <x-ispa::button variant="primary" native-type="submit"
                x-on:click="if ($root.querySelector('[name=status]:checked')?.value === 'finished') { $event.preventDefault(); $ispaConfirm({{ Illuminate\Support\Js::from($finish) }}).then((yes) => yes && $root.requestSubmit()) }">{{ $isNew ? 'Add course' : 'Save' }}</x-ispa::button>
            <x-ispa::button :href="$isNew ? route('courses.index') : route('courses.show', $course)">Cancel</x-ispa::button>
        </div>
    </x-ispa::form>
</x-layout>
