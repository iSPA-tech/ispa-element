{{--
    Add or edit one record in a dialog, with its button. Needs the Blade package from 2026.12.25 (`form-key`, `send-once`, `opener`).
    <x-person-dialog :action="route('people.store')" />
    @foreach ($people as $person) <x-person-dialog :action="route('people.update', $person)" :person="$person" /> @endforeach
    The controller is ordinary: `$request->validate([...])`, save, `return back()->with('status', '...')`.
--}}
@props(['action', 'person' => null])
@php
    $key = 'person-'.(data_get($person, 'id') ?? 'new');
    $title = $person ? 'Edit '.data_get($person, 'name') : 'New person';
    // What is stored, not what was typed before a refusal: against these values the page knows whether something would be lost.
    $stored = ['name' => (string) data_get($person, 'name'), 'email' => (string) data_get($person, 'email')];
    $refused = \IspaTech\Element\Blade\Support::refused($key);
    // The dialog has these fields: an error of any other key has to be told above them.
    $elsewhere = $refused ? collect($errors->getMessages())->except(array_keys($stored))->flatten() : collect();
@endphp
<div
    x-data="{
        stored: @js($stored),
        init() {
            // The page was loaded again by `drop`: the focus goes back to the button.
            if (location.hash !== '#open-{{ $key }}') return
            history.replaceState(history.state, '', location.pathname + location.search)
            this.$nextTick(() => document.getElementById('open-{{ $key }}').focus())
        },
        field(name) { return document.getElementById('form-{{ $key }}').elements[name] },
        changed() { return Object.entries(this.stored).some(([name, value]) => this.field(name).value !== value) },
        drop() {
            // After a refusal the page still shows its messages: a fresh one has neither them nor the typed values.
            if (@js($refused)) return (location.hash = 'open-{{ $key }}', location.reload())
            for (const [name, value] of Object.entries(this.stored)) {
                this.field(name).value = value
                this.field(name).dispatchEvent(new Event('input', { bubbles: true }))
            }
            this.$dispatch('ispa-dialog-close', { id: 'dialog-{{ $key }}' })
        },
        leaving: false,
    }"
    x-on:submit="leaving = true"
    x-on:pageshow.window="leaving = false"
    x-on:beforeunload.window="!leaving && !@js($refused) && changed() && $event.preventDefault()"
    {{ $attributes }}
>
    <x-ispa::button :id="'open-'.$key" :variant="$person ? 'default' : 'primary'" :aria-label="$title" x-on:click="$dispatch('ispa-dialog-open', { id: 'dialog-{{ $key }}' })">{{ $person ? 'Edit' : 'New person' }}</x-ispa::button>

    <x-ispa::modal
        :id="'dialog-'.$key"
        :title="$title"
        :open="$refused"
        :opener="'open-'.$key"
        :ok-form="'form-'.$key"
        ok-text="Save"
        x-on:ispa-cancel="if (changed()) { $event.preventDefault(); $dispatch('ispa-dialog-open', { id: 'ask-{{ $key }}' }) }"
    >
        <x-ispa::form :id="'form-'.$key" :action="$action" :method="$person ? 'put' : 'post'" :form-key="$key" send-once error-summary novalidate layout="vertical">
            @foreach ($elsewhere as $message)
                <x-ispa::alert variant="danger" :message="$message" class="mb-4" />
            @endforeach
            <x-ispa::form-item name="name" label="Name" required>
                <x-ispa::input name="name" :model-value="$stored['name']" />
            </x-ispa::form-item>
            <x-ispa::form-item name="email" label="Email" required>
                <x-ispa::input name="email" type="email" :model-value="$stored['email']" />
            </x-ispa::form-item>
        </x-ispa::form>
    </x-ispa::modal>

    <x-ispa::modal :id="'ask-'.$key" title="Discard changes?" :width="420" ok-text="Discard" ok-type="danger" cancel-text="Keep editing" x-on:ispa-ok="drop()">
        <p>What you typed has not been saved.</p>
    </x-ispa::modal>
</div>
