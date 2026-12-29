<x-ispa::form action="/names" method="post">
    <x-ispa::form-item label="Name" html-for="name" name="name" :required="true">
        <x-ispa::input id="name" name="name" required />
    </x-ispa::form-item>
    <x-ispa::button native-type="submit" variant="primary">Save</x-ispa::button>
</x-ispa::form>
