{{-- Listeners of the page on components that listen to the same events themselves. `$store.log` keeps what the page heard. --}}
<x-laravel::page title="Listeners">
    <script>document.addEventListener('alpine:init', () => Alpine.store('log', []))</script>
    <main x-data="{ load(id) { $store.log.push('open ' + id) } }">
        <button type="button" x-on:click="$dispatch('ispa-dialog-open', { id: 'rename' })">Rename</button>
        <button type="button" x-on:click="$dispatch('ispa-dialog-open', { id: 'archive' })">Archive</button>
        <button type="button" x-on:click="$dispatch('ispa-dialog-open', { id: 'filters' })">Filters</button>

        {{-- The event reaches every dialog of the page: `detail.id` says which one is meant. --}}
        <x-ispa::modal id="rename" title="Rename the list" x-on:ispa-dialog-open.window="$event.detail.id === 'rename' && load('rename')" x-on:click="$store.log.push('click rename')">
            <label>Name <input name="name"></label>
        </x-ispa::modal>
        <x-ispa::modal id="archive" title="Archive the list" x-on:ispa-dialog-open.window="$event.detail.id === 'archive' && load('archive')" @ispa-dialog-open.window="$store.log.push('any')" x-on:ispa-cancel="if ($store.keep) $event.preventDefault()">
            It leaves the overview.
        </x-ispa::modal>
        <x-ispa::drawer id="filters" title="Filters" x-on:ispa-dialog-open.window="$event.detail.id === 'filters' && load('filters')">
            <label>City <input name="city"></label>
        </x-ispa::drawer>

        <x-ispa::toggle-button label="Like" x-on:click="$store.log.push('like')" />
        <x-ispa::input aria-label="Search" type="search" allow-clear show-count x-on:input="$store.log.push('input ' + $event.target.value)" />
        <x-ispa::checkbox name="all" indeterminate x-on:change="$store.log.push('all')" x-init="$store.log.push('ready')">All</x-ispa::checkbox>
    </main>
</x-laravel::page>
