<x-layout :title="$student->name">
    <x-slot:above>
        <x-ispa::breadcrumb class="mb-2" :items="[['label' => 'Students', 'href' => route('students.index')], ['label' => $student->name]]" />
    </x-slot:above>
    <x-slot:actions>
        <div class="flex flex-wrap gap-2">
            @if ($courses->isNotEmpty())
                <x-ispa::button id="enrol-button" variant="primary" x-data x-on:click="$dispatch('ispa-dialog-open', { id: 'enrol' })">Enrol in a course</x-ispa::button>
            @endif
            <x-ispa::button :href="route('students.edit', $student)">Edit</x-ispa::button>
        </div>
    </x-slot:actions>

    <div class="mt-4 rounded-lg border border-border bg-surface p-4">
        <x-ispa::descriptions size="small" :column="['xs' => 1, 'sm' => 2, 'lg' => 4]">
            @if ($student->contact)<x-ispa::descriptions-item label="Parent or guardian">{{ $student->contact }}</x-ispa::descriptions-item>@endif
            <x-ispa::descriptions-item label="Telephone"><a href="{{ $student->telephone() }}" class="underline underline-offset-2">{{ $student->phone }}</a></x-ispa::descriptions-item>
            <x-ispa::descriptions-item label="Email">@if ($student->email)<a href="mailto:{{ $student->email }}" class="wrap-anywhere underline underline-offset-2">{{ $student->email }}</a>@else None @endif</x-ispa::descriptions-item>
            <x-ispa::descriptions-item label="Speaks">{{ $student->language }}</x-ispa::descriptions-item>
        </x-ispa::descriptions>
    </div>

    <div class="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div class="flex flex-col gap-8">
            <section aria-labelledby="now">
                <h2 id="now" class="font-semibold">Courses now</h2>
                @if ($current->isEmpty())
                    <p class="mt-1 text-sm text-ink-muted">Not on any course at the moment.</p>
                @else
                    <ul role="list" class="mt-3 divide-y divide-border rounded-lg border border-border bg-surface">
                        @foreach ($current as $enrolment)
                            <li class="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
                                <div class="min-w-0 flex-1 basis-48">
                                    <a href="{{ route('courses.show', $enrolment->course) }}" class="font-medium underline decoration-border-strong underline-offset-2 hover:decoration-current">{{ $enrolment->course->title }}</a>
                                    <p class="text-sm text-ink-muted">{{ $enrolment->course->when() }}, {{ $enrolment->course->room }}<br>{{ $enrolment->course->starts_on->isFuture() ? 'Starts' : 'Since' }} {{ $enrolment->course->starts_on->format('j M Y') }}</p>
                                </div>
                                @if ($enrolment->state === 'confirmed')
                                    <x-ispa::badge variant="success">Has a seat</x-ispa::badge>
                                @else
                                    <x-ispa::badge variant="warning">Waiting, number {{ $enrolment->place() }}</x-ispa::badge>
                                @endif
                                <x-cancel-button :enrolment="$enrolment" :student="$student" :course="$enrolment->course" />
                            </li>
                        @endforeach
                    </ul>
                @endif
            </section>

            @if ($past->isNotEmpty())
                <section aria-labelledby="past">
                    <h2 id="past" class="font-semibold">Before</h2>
                    <ul role="list" class="mt-3 divide-y divide-border rounded-lg border border-border bg-surface">
                        @foreach ($past as $enrolment)
                            <li class="flex flex-wrap items-baseline justify-between gap-x-4 px-4 py-3">
                                <a href="{{ route('courses.show', $enrolment->course) }}" class="font-medium underline decoration-border-strong underline-offset-2 hover:decoration-current">{{ $enrolment->course->title }}</a>
                                <span class="text-sm text-ink-muted">{{ $enrolment->course->term()->label() }}, {{ ['confirmed' => 'took part', 'waiting' => 'got no seat', 'cancelled' => 'cancelled'][$enrolment->state] }}</span>
                            </li>
                        @endforeach
                    </ul>
                </section>
            @endif
        </div>

        @if ($events->isNotEmpty())
            <section aria-labelledby="history">
                <h2 id="history" class="font-semibold">Latest changes</h2>
                <x-history class="mt-3" :events="$events" :about="fn ($event) => $event->enrolment->course->title" />
            </section>
        @endif
    </div>

    @if ($courses->isNotEmpty())
        @php
            // Without a free seat, or with people who wait for one, a new caller goes to the end of the line.
            [$withSeat, $inLine] = $courses->partition(fn ($course) => $course->free() > 0 && $course->waiting_count === 0);
            $option = fn ($course) => ['value' => $course->id, 'label' => "{$course->title}, {$course->days()} {$course->starts_at} (".($course->free() ? "{$course->free()} free" : 'full').($course->waiting_count ? ", {$course->waiting_count} waiting" : '').')'];
            $options = array_values(array_filter([
                ['label' => 'Seats free', 'options' => $withSeat->map($option)->values()->all()],
                ['label' => 'With a waiting list, or full', 'options' => $inLine->map($option)->values()->all()],
            ], fn ($group) => $group['options'] !== []));
        @endphp
        <x-ispa::modal id="enrol" title="Enrol in a course" :open="IspaTech\Element\Blade\Support::refused('enrol')" opener="enrol-button" ok-form="enrol-form" ok-text="Enrol">
            <p class="mb-4 text-sm text-ink-muted">{{ $student->name }}</p>
            {{-- A course in the second group chooses the waiting list. The person can still change it, and the server has the last word. --}}
            <x-ispa::form id="enrol-form" method="post" :action="route('students.enrol', $student)" form-key="enrol" layout="vertical" novalidate send-once
                x-data="{ inLine: {{ Illuminate\Support\Js::from($inLine->pluck('id')) }} }"
                x-on:change="if ($event.target.name === 'course_id') $root.querySelector(`[name=state][value=${inLine.includes(+$event.target.value) ? 'waiting' : 'confirmed'}]`).checked = true">
                <x-ispa::form-item name="course_id" label="Course" required>
                    <x-ispa::select name="course_id" placeholder="Choose a course" :options="$options" autofocus required />
                </x-ispa::form-item>
                <x-ispa::form-item name="state" label="Place" required class="mb-0!">
                    <x-ispa::radio-group name="state" option-type="card" :cols="2" aria-label="Place" model-value="confirmed" :options="[
                        ['value' => 'confirmed', 'label' => 'A seat', 'description' => 'When the course has one free'],
                        ['value' => 'waiting', 'label' => 'Waiting list', 'description' => 'At the end of the line'],
                    ]" />
                </x-ispa::form-item>
            </x-ispa::form>
        </x-ispa::modal>
    @endif
</x-layout>
