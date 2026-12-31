<x-layout title="Students">
    <x-slot:actions>
        <x-ispa::button variant="primary" :href="route('students.create')">New student</x-ispa::button>
    </x-slot:actions>

    <form method="get" action="{{ route('students.index') }}" role="search" class="mt-4 flex gap-2">
        <x-ispa::input name="q" type="search" class="min-w-0 flex-1" aria-label="Search students" placeholder="Name, parent, telephone or email" autocomplete="off" :model-value="$search" />
    </form>

    @if ($students->isEmpty())
        <div class="mt-12">
            @if ($search !== '')
                <x-ispa::empty title="No student fits" description="Accents do not matter: “nguyen” finds Nguyễn.">
                    <x-slot:action>
                        <div class="flex flex-wrap justify-center gap-2">
                            <x-ispa::button variant="primary" :href="route('students.create', ['name' => $search])">Add as a new student</x-ispa::button>
                            <x-ispa::button :href="route('students.index')">Show all students</x-ispa::button>
                        </div>
                    </x-slot:action>
                </x-ispa::empty>
            @else
                <x-ispa::empty title="No students yet" description="Add the first one with the button at the top." />
            @endif
        </div>
    @else
        <p class="mt-4 flex flex-wrap items-center gap-3 text-sm text-ink-muted">
            <span role="status" tabindex="-1" @if ($search !== '' || $students->currentPage() > 1) autofocus @endif>{{ $students->total() }} {{ Str::plural('student', $students->total()) }}@if ($students->hasPages()), page {{ $students->currentPage() }} of {{ $students->lastPage() }}@endif</span>
            @if ($search !== '')
                <a href="{{ route('students.index') }}" class="text-primary-ink underline underline-offset-2">Show all students</a>
            @endif
        </p>

        <x-ispa::table class="mt-3 max-md:hidden" row-key="id" size="middle" :data-source="$students" :pagination="false" :columns="[
            ['title' => 'Name', 'key' => 'name'],
            ['title' => 'Contact', 'key' => 'contact'],
            ['title' => 'Speaks', 'dataIndex' => 'language'],
            ['title' => 'Courses now', 'key' => 'courses'],
        ]">
            @ispaCell('name')
                <a href="{{ route('students.show', $record) }}" class="font-semibold underline decoration-border-strong underline-offset-2 hover:decoration-current">{{ $record->name }}</a>
            @endIspaCell
            @ispaCell('contact')
                <x-contact :student="$record" />
            @endIspaCell
            @ispaCell('courses')
                @include('students.courses', ['student' => $record])
            @endIspaCell
        </x-ispa::table>

        <ul role="list" class="mt-3 divide-y divide-border rounded-lg border border-border bg-surface md:hidden">
            @foreach ($students as $student)
                <li class="p-4">
                    <a href="{{ route('students.show', $student) }}" class="font-semibold underline decoration-border-strong underline-offset-2">{{ $student->name }}</a>
                    <x-contact :student="$student" class="block" />
                    <div class="mt-1 text-sm">@include('students.courses')</div>
                </li>
            @endforeach
        </ul>

        <x-pages :rows="$students" />
    @endif
</x-layout>
