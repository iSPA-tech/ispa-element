@php
    // As many dates as fit on a sheet in portrait. A longer course gets a new sheet from the date after.
    $dates = array_slice($course->dates(), 0, 10);
@endphp
<x-layout :title="$course->title">
    <x-slot:above>
        <x-ispa::breadcrumb class="mb-2 print:hidden" :items="[['label' => 'Courses', 'href' => route('courses.index')], ['label' => $course->title, 'href' => route('courses.show', $course)], ['label' => 'List for the teacher']]" />
    </x-slot:above>
    <x-slot:actions>
        <x-ispa::button class="print:hidden" variant="primary" x-data x-on:click="window.print()">Print</x-ispa::button>
    </x-slot:actions>

    <p class="mt-1 text-sm">{{ $course->teacher }}. {{ $course->when() }}, {{ $course->room }}. {{ $course->starts_on->format('j M Y') }} to {{ $course->ends_on->format('j M Y') }}</p>
    <p class="text-sm text-ink-muted print:text-black">{{ $confirmed->count() }} of {{ $course->capacity }} seats. As of {{ now()->format('j M Y, H:i') }}</p>

    @if ($confirmed->isEmpty())
        <x-ispa::empty class="mt-12" title="Nobody has a seat yet" description="The list fills when students are enrolled." />
    @else
        {{-- A plain table: it has to fit on paper, and the boxes are for a pen. On a phone the boxes are left out. --}}
        <table class="mt-4 w-full border-collapse text-left text-sm">
            <thead>
                <tr class="border-b-2 border-border-strong print:border-black">
                    <th scope="col" class="w-8 py-2 pr-2 font-semibold"><abbr title="Number" class="no-underline">No.</abbr></th>
                    <th scope="col" class="py-2 pr-3 font-semibold">Name</th>
                    <th scope="col" class="py-2 pr-3 font-semibold">Contact</th>
                    @foreach ($dates as $date)
                        <th scope="col" class="hidden w-10 border-l border-border px-1 py-2 text-center text-xs font-medium md:table-cell print:table-cell print:border-black">{{ $date->format('j') }}<br>{{ $date->format('M') }}</th>
                    @endforeach
                </tr>
            </thead>
            <tbody>
                @foreach ($confirmed as $enrolment)
                    <tr class="break-inside-avoid border-b border-border print:border-black">
                        <td class="py-2 pr-2 text-ink-muted tabular-nums print:text-black">{{ $loop->iteration }}</td>
                        <th scope="row" class="py-2 pr-3 font-medium">{{ $enrolment->student->name }}</th>
                        <td class="py-2 pr-3">@if ($enrolment->student->contact)<span class="block">{{ $enrolment->student->contact }}</span>@endif<span class="whitespace-nowrap">{{ $enrolment->student->phone }}</span></td>
                        @foreach ($dates as $date)
                            <td class="hidden border-l border-border md:table-cell print:table-cell print:border-black"></td>
                        @endforeach
                    </tr>
                @endforeach
            </tbody>
        </table>
    @endif
</x-layout>
