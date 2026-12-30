{{--
    A delete button that asks first. <x-delete-button :action="route('people.destroy', $person)" :name="$person->name" />
    Without JavaScript the button sends the form at once: the server has to authorise the request in any case.
--}}
@props(['action', 'name'])
<x-ispa::form
    :action="$action"
    method="delete"
    x-data="{ sent: false }"
    x-on:submit="sent ? $event.preventDefault() : (sent = true)"
    x-on:pageshow.window="sent = false"
    {{ $attributes->class('inline') }}
>
    <x-ispa::popconfirm :title="'Delete '.$name.'?'" description="This cannot be undone." ok-text="Delete" :ok-button-props="['danger' => true]">
        <x-ispa::button danger native-type="submit" :aria-label="'Delete '.$name">Delete</x-ispa::button>
    </x-ispa::popconfirm>
</x-ispa::form>
