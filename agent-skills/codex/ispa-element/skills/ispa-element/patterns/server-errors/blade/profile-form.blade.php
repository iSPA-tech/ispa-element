{{--
    A form that shows what `$request->validate()` refused: at each field, in a summary with links, and with the typed values.
    <x-profile-form :action="route('profile.store')" />
--}}
@props(['action', 'name' => '', 'email' => ''])
<x-ispa::form :action="$action" method="post" layout="vertical" error-summary novalidate {{ $attributes }}>
    {{-- Errors of keys that have no field here would be invisible. --}}
    @foreach (collect($errors->getMessages())->except(['name', 'email']) as $messages)
        <x-ispa::alert variant="danger" :message="$messages[0]" class="mb-4" />
    @endforeach
    <x-ispa::form-item name="name" label="Name" required>
        <x-ispa::input name="name" :model-value="$name" />
    </x-ispa::form-item>
    <x-ispa::form-item name="email" label="Email" required>
        <x-ispa::input name="email" type="email" :model-value="$email" />
    </x-ispa::form-item>
    <x-ispa::button native-type="submit" variant="primary">Save</x-ispa::button>
</x-ispa::form>
