<x-ispa::form action="/tags/7" method="delete">
    {{-- OK sends the form; without Alpine the button sends it at once. --}}
    <x-ispa::popconfirm title="Delete this tag?" ok-text="Delete" ok-type="danger">
        <x-ispa::button native-type="submit" :danger="true">Delete</x-ispa::button>
    </x-ispa::popconfirm>
</x-ispa::form>
