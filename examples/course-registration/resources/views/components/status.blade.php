{{-- The status of a course, as a word in a colour. --}}
@props(['status'])
<x-ispa::badge :variant="['draft' => 'default', 'open' => 'success', 'closed' => 'warning', 'finished' => 'default'][$status]">{{ App\Models\Course::STATUSES[$status] }}</x-ispa::badge>
