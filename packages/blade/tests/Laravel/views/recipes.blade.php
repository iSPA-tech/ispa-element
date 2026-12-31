{{-- The samples of `docs/forms.md` that need a browser. `RecipesTest` keeps the two the same. --}}
@php
    $list = (object) ['id' => 7, 'shared' => (bool) request('shared')];
    $post = (object) ['title' => 'The "best" of <b>Dune</b> & Joe\'s'];
@endphp
<x-laravel::page title="Recipes">
    @if (session('status'))
        <x-ispa::alert variant="success" dismissible>{{ session('status') }}</x-ispa::alert>
    @endif

    <x-ispa::form method="post" action="/recipes/bookings" layout="vertical" aria-label="Booking" error-summary>
        <x-ispa::form-item name="boat" label="Boat">
            <x-ispa::input name="boat_id" :status="$errors->has('boat') ? 'error' : ''" :aria-describedby="$errors->has('boat') ? 'boat-error' : null" />
            @error('boat')
                <x-slot:help><span id="boat-error">{{ $message }}</span></x-slot:help>
            @enderror
        </x-ispa::form-item>
        <x-ispa::form-item name="day" label="Day">
            <x-ispa::date-picker name="day" />
        </x-ispa::form-item>
        <x-ispa::button native-type="submit">Book</x-ispa::button>
    </x-ispa::form>

    <div
        x-data="{
            isShared: @js($list->shared),
            stored: @js($list->shared),
            saving: false,
            failed: false,
            async save() {
                if (this.saving) return
                this.saving = true
                this.failed = false
                while (this.isShared !== this.stored) {
                    const wanted = this.isShared
                    const answer = await fetch('/lists/{{ $list->id }}/shared', {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-TOKEN': '{{ csrf_token() }}' },
                        body: JSON.stringify({ shared: wanted }),
                    }).catch(() => null)
                    if (answer?.ok) {
                        this.stored = wanted
                    } else {
                        this.isShared = this.stored
                        this.failed = true
                    }
                }
                this.saving = false
            },
        }"
    >
        <x-ispa::switch title="Shared with the team" x-model="isShared" x-on:change="isShared = $event.detail; save()" />
        <p role="status" x-text="failed ? 'This was not saved. The switch shows what is stored.' : ''"></p>
    </div>

    <x-ispa::button x-data x-on:click="$dispatch('ispa-dialog-open', { id: 'rename' })">Rename</x-ispa::button>
    <x-ispa::modal id="rename" title="Rename the list" ok-form="rename-form" x-on:ispa-cancel="if (document.getElementById('rename-form').hasAttribute('data-sending')) $event.preventDefault()">
        <x-ispa::form id="rename-form" method="post" action="/lists/7/name" layout="vertical" send-once>
            <x-ispa::form-item name="name" label="Name">
                <x-ispa::input name="name" />
            </x-ispa::form-item>
        </x-ispa::form>
    </x-ispa::modal>

    <x-ispa::form method="post" action="/recipes/bookings" aria-label="Delete">
        <x-ispa::button native-type="submit" x-data x-ispa-confirm.danger="{{ Js::from(['title' => 'Delete '.$post->title.'?', 'okText' => 'Delete']) }}">Delete</x-ispa::button>
    </x-ispa::form>
</x-laravel::page>
