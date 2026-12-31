{{--
    A form that asks the browser to confirm before a changed page is left: reload, a closed tab, a link or Back.
    <x-guarded-form :action="route('profile.update')" :name="$user->name" :about="$user->about" />
    It needs Alpine. `novalidate` leaves the checks to the server, which sends the typed values back.
--}}
@props(['action', 'name' => '', 'about' => ''])
{{-- A page that came back with errors holds input that is not saved yet. --}}
<x-ispa::form
    :action="$action"
    method="put"
    layout="vertical"
    x-data="{ changed: {{ $errors->any() ? 'true' : 'false' }}, leaving: false }"
    x-on:input="changed = true"
    x-on:change="changed = true"
    x-on:reset="changed = false"
    x-on:submit="leaving = true"
    x-on:pageshow.window="leaving = false"
    x-on:beforeunload.window="changed && !leaving && $event.preventDefault()"
    {{ $attributes }}
>
    <x-ispa::form-item name="name" label="Name" required>
        <x-ispa::input name="name" :model-value="$name" />
    </x-ispa::form-item>
    <x-ispa::form-item name="about" label="About">
        <x-ispa::textarea name="about" :model-value="$about" />
    </x-ispa::form-item>
    <div class="flex items-center gap-3">
        <x-ispa::button native-type="submit" variant="primary">Save</x-ispa::button>
        <span class="text-sm text-ink-muted" role="status" x-text="changed ? 'Unsaved changes' : ''"></span>
    </div>
</x-ispa::form>
