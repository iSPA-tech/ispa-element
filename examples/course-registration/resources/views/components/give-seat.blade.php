{{-- Moves somebody up from the waiting list. Before others who wait longer it asks first. --}}
@props(['enrolment', 'student', 'before' => null, 'variant' => 'default'])
<x-ispa::form method="put" :action="route('enrolments.confirm', $enrolment)" class="inline" send-once x-data>
    @if ($before)
        <x-ispa::button native-type="submit" :variant="$variant" :aria-label="'Give the seat to '.$student->name"
            x-ispa-confirm="{{ Illuminate\Support\Js::from($before->student->name.' has waited longer. Give the seat to '.$student->name.' all the same?') }}">Give seat</x-ispa::button>
    @else
        <x-ispa::button native-type="submit" :variant="$variant" :aria-label="'Give the seat to '.$student->name">{{ filled($slot) ? $slot : 'Give seat' }}</x-ispa::button>
    @endif
</x-ispa::form>
