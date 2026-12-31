@php
    $filtered = $search !== '' || $status !== '' || $term;
    $statusOptions = collect(App\Models\Course::STATUSES)->map(fn ($label, $value) => compact('label', 'value'))->prepend(['value' => '', 'label' => 'Any status'])->values()->all();
    $termOptions = $terms->map(fn ($one) => ['value' => $one->key(), 'label' => $one->label()])->prepend(['value' => '', 'label' => 'Any term'])->all();
@endphp
<x-layout title="Courses">
    <x-slot:actions>
        <x-ispa::button variant="primary" :href="route('courses.create')">New course</x-ispa::button>
    </x-slot:actions>

    <form method="get" action="{{ route('courses.index') }}" role="search" class="mt-4 flex flex-wrap gap-2">
        <x-ispa::input name="q" class="min-w-0 basis-full md:flex-1 md:basis-0" aria-label="Search courses" placeholder="Title, weekday, teacher or room" autocomplete="off" :model-value="$search" />
        <x-ispa::select name="status" class="min-w-0 flex-1 md:w-36 md:flex-none" aria-label="Status" :model-value="$status" :options="$statusOptions" />
        <x-ispa::select name="term" class="min-w-0 flex-1 md:w-40 md:flex-none" aria-label="Term" :model-value="$term?->key() ?? ''" :options="$termOptions" />
        <x-ispa::button native-type="submit">Search</x-ispa::button>
    </form>

    @if ($courses->isEmpty())
        <div class="mt-12">
            @if ($filtered)
                <x-ispa::empty title="No course fits" description="Try fewer words, or another status or term.">
                    <x-slot:action><x-ispa::button :href="route('courses.index')">Show all courses</x-ispa::button></x-slot:action>
                </x-ispa::empty>
            @else
                <x-ispa::empty title="No courses yet" description="Add the first one with the button at the top." />
            @endif
        </div>
    @else
        <p class="mt-4 flex flex-wrap items-center gap-3 text-sm text-ink-muted">
            {{-- After a search the focus starts at the answer. --}}
            <span role="status" tabindex="-1" @if ($filtered || $courses->currentPage() > 1) autofocus @endif>{{ $courses->total() }} {{ Str::plural('course', $courses->total()) }}@if ($courses->hasPages()), page {{ $courses->currentPage() }} of {{ $courses->lastPage() }}@endif</span>
            @if ($filtered)
                <a href="{{ route('courses.index') }}" class="text-primary-ink underline underline-offset-2">Show all courses</a>
            @endif
        </p>

        <x-ispa::table class="mt-3" stack="md" caption="Courses" row-key="id" size="middle" :data-source="$courses" :pagination="false" :columns="[
            ['title' => 'Course', 'key' => 'course'],
            ['title' => 'When', 'key' => 'when'],
            ['title' => 'Room', 'dataIndex' => 'room'],
            ['title' => 'Seats', 'key' => 'seats', 'width' => 170],
            ['title' => 'Waiting', 'dataIndex' => 'waiting_count', 'align' => 'right'],
            ['title' => 'Status', 'key' => 'status'],
        ]">
            @ispaCell('course')
                <a href="{{ route('courses.show', $record) }}" class="font-semibold underline decoration-border-strong underline-offset-2 hover:decoration-current">{{ $record->title }}</a>
                <span class="block text-ink-muted">{{ $record->teacher }}</span>
            @endIspaCell
            @ispaCell('when')
                <span class="whitespace-nowrap">{{ $record->when() }}</span>
                <span class="block whitespace-nowrap text-ink-muted">{{ $record->starts_on->format($record->starts_on->year === $record->ends_on->year ? 'j M' : 'j M Y') }} to {{ $record->ends_on->format('j M Y') }}</span>
            @endIspaCell
            @ispaCell('seats')
                <x-seats :course="$record" />
            @endIspaCell
            @ispaCell('waiting_count')
                @if ($value)<span class="tabular-nums">{{ $value }}</span>@endif
            @endIspaCell
            @ispaCell('status')
                <x-status :status="$record->status" />
            @endIspaCell
        </x-ispa::table>

        <x-pages :rows="$courses" />
    @endif
</x-layout>
