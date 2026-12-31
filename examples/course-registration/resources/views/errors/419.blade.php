<x-layout title="This page is too old">
    <x-ispa::result status="warning" sub-title="It was open for a long time, so nothing was saved. Go back, reload the page and send the form again.">
        <x-slot:extra><x-ispa::button variant="primary" :href="route('today')">Go to today</x-ispa::button></x-slot:extra>
    </x-ispa::result>
</x-layout>
