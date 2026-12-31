@php
    $isNew = ! $student->exists;
    $back = $course ? route('courses.show', $course) : ($isNew ? route('students.index') : route('students.show', $student));
@endphp
<x-layout :title="$isNew ? 'New student' : 'Edit '.$student->name">
    <x-slot:above>
        <x-ispa::breadcrumb class="mb-2" :items="array_values(array_filter([['label' => 'Students', 'href' => route('students.index')], $isNew ? null : ['label' => $student->name, 'href' => route('students.show', $student)], ['label' => $isNew ? 'New' : 'Edit']]))" />
    </x-slot:above>

    @if ($course)
        <p class="mt-1 text-sm text-ink-muted">After this, choose the place in {{ $course->title }}.</p>
    @endif

    <x-ispa::form class="mt-4 max-w-2xl rounded-lg border border-border bg-surface p-4 sm:p-6" :method="$isNew ? 'post' : 'put'" :action="$isNew ? route('students.store') : route('students.update', $student)" layout="vertical" novalidate send-once
        x-data="studentForm" x-on:submit.prevent="$dispatch('ispa-send-wait', send($el))">
        <p role="alert" class="mb-4 text-danger" x-show="notice" x-text="notice" x-cloak></p>
        @if ($course)<input type="hidden" name="course" value="{{ $course->id }}">@endif
        <x-ispa::form-item name="name" label="Name" required>
            <x-ispa::input name="name" :model-value="$student->name" autocomplete="off" required :autofocus="$isNew && $errors->isEmpty()" />
        </x-ispa::form-item>
        <x-ispa::form-item name="contact" label="Parent or guardian" extra="Whom to call, when it is not the student.">
            <x-ispa::input name="contact" :model-value="$student->contact" autocomplete="off" />
        </x-ispa::form-item>
        <div class="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
            <x-ispa::form-item name="phone" label="Telephone" required class="mb-6!">
                <x-ispa::input name="phone" type="tel" :model-value="$student->phone" autocomplete="off" required />
            </x-ispa::form-item>
            <x-ispa::form-item name="email" label="Email" class="mb-6!">
                <x-ispa::input name="email" type="email" :model-value="$student->email" autocomplete="off" />
            </x-ispa::form-item>
        </div>
        <x-ispa::form-item name="language" label="Speaks" required>
            <x-ispa::radio-group name="language" option-type="button" aria-label="Speaks" :model-value="$student->language" :options="config('centre.languages')" />
        </x-ispa::form-item>
        <div class="flex gap-2">
            <x-ispa::button variant="primary" native-type="submit">{{ $isNew ? 'Add student' : 'Save' }}</x-ispa::button>
            <x-ispa::button :href="$back">Cancel</x-ispa::button>
        </div>
    </x-ispa::form>
</x-layout>
