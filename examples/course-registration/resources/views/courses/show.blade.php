@php
    use IspaTech\Element\Blade\Support;

    $free = $course->free();
    $open = $course->status === 'open';
    $readOnly = $course->status === 'finished';
    $next = $waiting->first();
    $seatToGive = ! $readOnly && $free > 0 && $next;
@endphp
<x-layout :title="$course->title" :heading-focus="! $seatToGive">
    <x-slot:above>
        <x-ispa::breadcrumb class="mb-2" :items="[['label' => 'Courses', 'href' => route('courses.index')], ['label' => $course->title]]" />
    </x-slot:above>
    <x-slot:actions>
        <div class="flex flex-wrap gap-2">
            @if ($open)
                <x-ispa::button id="enrol-button" variant="primary" x-data x-on:click="$dispatch('ispa-dialog-open', { id: 'enrol' })">Enrol a student</x-ispa::button>
            @endif
            <x-ispa::button :href="route('courses.sheet', $course)">List for the teacher</x-ispa::button>
            @unless ($readOnly)
                <x-ispa::button :href="route('courses.edit', $course)">Edit</x-ispa::button>
            @endunless
        </div>
    </x-slot:actions>

    @if ($seatToGive)
        {{-- After a cancellation this is the next thing to do, so the focus starts here. --}}
        <section aria-labelledby="next" class="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border-strong bg-primary-soft p-4">
            <div>
                <h2 id="next" tabindex="-1" class="font-semibold outline-offset-4" @if (session('status') && ! $chosen) autofocus @endif>{{ $free }} {{ Str::plural('seat', $free) }} free, {{ $next->student->name }} is next</h2>
                <p class="mt-1 text-sm">Call <x-contact :student="$next->student" class="text-ink!" />@if ($next->note)<span class="block">Note: {{ $next->note }}</span>@endif</p>
            </div>
            <x-give-seat :enrolment="$next" :student="$next->student" variant="primary">Give seat to {{ $next->student->name }}</x-give-seat>
        </section>
    @elseif ($readOnly)
        <x-ispa::alert class="mt-4" message="This course is finished. It is kept for reference and cannot be changed." />
    @elseif ($course->status === 'draft')
        <x-ispa::alert class="mt-4" message="This course is a draft. Set it to open to enrol students." />
    @elseif ($course->status === 'closed')
        <x-ispa::alert class="mt-4" message="Registration is closed. Seats can still be cancelled and passed on to the waiting list." />
    @endif

    <div class="mt-4 rounded-lg border border-border bg-surface p-4">
        <x-ispa::descriptions size="small" :column="['xs' => 1, 'sm' => 2, 'lg' => 4]">
            <x-ispa::descriptions-item label="When">{{ $course->when() }}<br>{{ $course->starts_on->format('j M Y') }} to {{ $course->ends_on->format('j M Y') }}</x-ispa::descriptions-item>
            <x-ispa::descriptions-item label="Where">{{ $course->room }}<br>{{ $course->teacher }}</x-ispa::descriptions-item>
            <x-ispa::descriptions-item label="Status"><x-status :status="$course->status" /></x-ispa::descriptions-item>
            <x-ispa::descriptions-item label="Seats"><x-seats :course="$course" class="w-40" /></x-ispa::descriptions-item>
        </x-ispa::descriptions>
    </div>

    <div class="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section aria-labelledby="confirmed">
            <div class="flex flex-wrap items-baseline justify-between gap-2">
                <h2 id="confirmed" class="font-semibold">On the course ({{ $confirmed->count() }})</h2>
                @if ($waiting->isNotEmpty())<a href="#waiting" class="text-sm text-primary-ink underline underline-offset-2 lg:hidden">{{ $waiting->count() }} waiting</a>@endif
            </div>
            @if ($confirmed->isEmpty())
                <p class="mt-1 text-sm text-ink-muted">Nobody has a seat yet.</p>
            @else
                <ul role="list" class="mt-3 divide-y divide-border rounded-lg border border-border bg-surface">
                    @foreach ($confirmed as $enrolment)
                        <li class="flex items-center gap-3 px-4 py-2">
                            <div class="min-w-0 flex-1 sm:flex sm:items-baseline sm:gap-4">
                                <a href="{{ route('students.show', $enrolment->student) }}" class="font-medium underline decoration-border-strong underline-offset-2 hover:decoration-current sm:w-44 sm:shrink-0">{{ $enrolment->student->name }}</a>
                                <x-contact :student="$enrolment->student" class="block" />
                            </div>
                            @unless ($readOnly)
                                <x-cancel-button :enrolment="$enrolment" :student="$enrolment->student" :course="$course" :next="$next" />
                            @endunless
                        </li>
                    @endforeach
                </ul>
            @endif

            @if ($cancelled->isNotEmpty())
                <x-ispa::collapse class="mt-4" size="xs">
                    <x-ispa::collapse-panel key="cancelled" :header="'Cancelled ('.$cancelled->count().')'">
                        <ul role="list" class="flex flex-col gap-2">
                            @foreach ($cancelled as $enrolment)
                                <li><a href="{{ route('students.show', $enrolment->student) }}" class="font-medium underline decoration-border-strong underline-offset-2">{{ $enrolment->student->name }}</a>
                                    <span class="text-sm text-ink-muted">{{ $enrolment->updated_at->format('j M Y') }}</span></li>
                            @endforeach
                        </ul>
                    </x-ispa::collapse-panel>
                </x-ispa::collapse>
            @endif
        </section>

        <div class="flex flex-col gap-8">
            <section aria-labelledby="waiting">
                <h2 id="waiting" class="scroll-mt-4 font-semibold">Waiting list ({{ $waiting->count() }})</h2>
                @if ($waiting->isEmpty())
                    <p class="mt-1 text-sm text-ink-muted">Nobody is waiting.</p>
                @else
                    <ol class="mt-3 divide-y divide-border rounded-lg border border-border bg-surface">
                        @foreach ($waiting as $enrolment)
                            <li class="p-4">
                                <div class="flex items-start gap-3">
                                    <span class="w-5 shrink-0 text-lg leading-6 font-semibold text-ink-muted tabular-nums">{{ $loop->iteration }}</span>
                                    <div class="min-w-0 flex-1">
                                        <a href="{{ route('students.show', $enrolment->student) }}" class="font-medium underline decoration-border-strong underline-offset-2 hover:decoration-current">{{ $enrolment->student->name }}</a>
                                        <x-contact :student="$enrolment->student" class="block" />
                                    </div>
                                    @unless ($readOnly)
                                        <x-cancel-button class="-mt-1.5" :enrolment="$enrolment" :student="$enrolment->student" :course="$course" />
                                    @endunless
                                </div>
                                @if ($readOnly)
                                    @if ($enrolment->note)<p class="mt-2 pl-8 text-sm">{{ $enrolment->note }}</p>@endif
                                @else
                                    <div class="mt-2 flex flex-wrap items-start gap-2 pl-8">
                                        {{-- Every row has this form. The key keeps the message and the typed text of a refused one apart from the others. --}}
                                        <x-ispa::form method="put" :action="route('enrolments.note', $enrolment)" :form-key="'note-'.$enrolment->id" class="flex min-w-0 flex-1 basis-56 gap-2" layout="vertical" novalidate send-once>
                                            <x-ispa::form-item name="note" class="mb-0! min-w-0 flex-1">
                                                <x-ispa::input name="note" :aria-label="'Note for '.$enrolment->student->name" placeholder="Note, such as “no answer, 6 pm”" autocomplete="off" :model-value="$enrolment->note"
                                                    :autofocus="Support::refused('note-'.$enrolment->id)" />
                                            </x-ispa::form-item>
                                            <x-ispa::button native-type="submit" :aria-label="'Save the note for '.$enrolment->student->name">Save</x-ispa::button>
                                        </x-ispa::form>
                                        @if ($free > 0 && ! $loop->first)
                                            <x-give-seat :enrolment="$enrolment" :student="$enrolment->student" :before="$next" />
                                        @endif
                                    </div>
                                @endif
                            </li>
                        @endforeach
                    </ol>
                @endif
            </section>

            @if ($events->isNotEmpty())
                <section aria-labelledby="history">
                    <h2 id="history" class="font-semibold">Latest changes</h2>
                    <x-history class="mt-3" :events="$events" :about="fn ($event) => $event->enrolment->student->name" />
                </section>
            @endif
        </div>
    </div>

    @if ($open)
        @include('courses.enrol')
    @endif
</x-layout>
