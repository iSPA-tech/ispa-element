<x-layout :title="today()->format('l, j F')">
    <x-slot:actions>
        <form method="get" action="{{ route('courses.index') }}" role="search" class="flex w-full gap-2 sm:w-96">
            <x-ispa::input name="q" type="search" class="min-w-0 flex-1" aria-label="Find a course" placeholder="Is there a seat? ceramics tuesday" autocomplete="off" />
        </form>
    </x-slot:actions>

    <section aria-labelledby="give" class="mt-6">
        <h2 id="give" class="font-semibold">Seats to give</h2>
        <p class="mt-1 text-sm text-ink-muted">
            {{ $waiting }} {{ Str::plural('person', $waiting) }} {{ $waiting === 1 ? 'is' : 'are' }} waiting.
            {{ $seatsToGive->isEmpty() ? 'None of their courses has a free seat, so there is nobody to call.' : 'These courses have a free seat for the next in line.' }}
        </p>
        @if ($seatsToGive->isNotEmpty())
            <ul role="list" class="mt-3 divide-y divide-border rounded-lg border border-border bg-surface">
                @foreach ($seatsToGive as $course)
                    @php($next = $course->waiting->first())
                    <li class="flex flex-wrap items-center gap-x-6 gap-y-3 p-4">
                        <div class="min-w-0 flex-1 basis-64">
                            <p><a href="{{ route('courses.show', $course) }}" class="font-semibold underline decoration-border-strong underline-offset-2 hover:decoration-current">{{ $course->title }}</a></p>
                            <p class="text-sm text-ink-muted">{{ $course->when() }}. {{ $course->free() }} free, {{ $course->waiting_count }} waiting</p>
                        </div>
                        <div class="min-w-0 flex-1 basis-64">
                            <p>Next: <a href="{{ route('students.show', $next->student) }}" class="font-semibold underline decoration-border-strong underline-offset-2 hover:decoration-current">{{ $next->student->name }}</a></p>
                            <x-contact :student="$next->student" />
                            @if ($next->note)<p class="text-sm text-ink-muted">Note: {{ $next->note }}</p>@endif
                        </div>
                        <x-give-seat :enrolment="$next" :student="$next->student" variant="primary" />
                    </li>
                @endforeach
            </ul>
        @endif
    </section>

    <div class="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section aria-labelledby="soon">
            <h2 id="soon" class="font-semibold">Starting in the next seven days</h2>
            @if ($startingSoon->isEmpty())
                <p class="mt-1 text-sm text-ink-muted">No course starts in the next seven days.</p>
            @else
                <ul role="list" class="mt-3 divide-y divide-border rounded-lg border border-border bg-surface">
                    @foreach ($startingSoon as $course)
                        <li class="flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
                            <p class="w-20 shrink-0 text-sm">
                                <span class="block font-semibold">{{ $course->starts_on->isToday() ? 'Today' : ($course->starts_on->isTomorrow() ? 'Tomorrow' : $course->starts_on->format('D j M')) }}</span>
                                <span class="text-ink-muted tabular-nums">{{ $course->starts_at }}</span>
                            </p>
                            <div class="min-w-0 flex-1 basis-40">
                                <p><a href="{{ route('courses.show', $course) }}" class="font-semibold underline decoration-border-strong underline-offset-2 hover:decoration-current">{{ $course->title }}</a></p>
                                <p class="text-sm text-ink-muted">{{ $course->room }}, {{ $course->teacher }}</p>
                            </div>
                            <x-seats :course="$course" class="w-32" />
                            <x-ispa::button :href="route('courses.sheet', $course)" :aria-label="'List for the teacher: '.$course->title">List</x-ispa::button>
                        </li>
                    @endforeach
                </ul>
            @endif
        </section>

        <section aria-labelledby="few">
            <h2 id="few" class="font-semibold">Last seats</h2>
            @if ($almostFull->isEmpty())
                <p class="mt-1 text-sm text-ink-muted">No open course is down to its last two seats.</p>
            @else
                <ul role="list" class="mt-3 divide-y divide-border rounded-lg border border-border bg-surface">
                    @foreach ($almostFull as $course)
                        <li class="flex items-center gap-4 p-4">
                            <div class="min-w-0 flex-1">
                                <p><a href="{{ route('courses.show', $course) }}" class="font-semibold underline decoration-border-strong underline-offset-2 hover:decoration-current">{{ $course->title }}</a></p>
                                <p class="text-sm text-ink-muted">{{ $course->when() }}</p>
                            </div>
                            <x-seats :course="$course" class="w-28 shrink-0" />
                        </li>
                    @endforeach
                </ul>
            @endif
        </section>
    </div>
</x-layout>
