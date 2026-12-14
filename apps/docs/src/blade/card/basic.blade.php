<div class="grid gap-6 p-6 sm:grid-cols-2" x-data="{ loading: true }">
    <x-ispa::card title="Delivery">
        <x-slot:extra><a class="text-primary-ink underline" href="#delivery">Edit</a></x-slot:extra>
        <p class="text-sm">Ships in two days.</p>
    </x-ispa::card>
    <x-ispa::card size="small" title="Small card" extra="Plain extra">
        <p class="text-sm">Tighter bar and body.</p>
    </x-ispa::card>
    <x-ispa::card :bordered="false" class="shadow-sm">
        <p class="text-sm">No title bar and no outline.</p>
    </x-ispa::card>
    {{-- The loading card is drawn by the server; a page that toggles it renders the other state. Here the toggle swaps both. --}}
    <div>
        <template x-if="loading"><x-ispa::card title="Loading" loading><p class="text-sm">Loaded content.</p></x-ispa::card></template>
        <template x-if="!loading"><x-ispa::card title="Loading"><p class="text-sm">Loaded content.</p></x-ispa::card></template>
    </div>
    <button class="self-start text-sm underline" type="button" x-on:click="loading = !loading">Toggle loading</button>
</div>
