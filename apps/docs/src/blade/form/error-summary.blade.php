{{-- A server page after a failed save: the error bag holds a message for two fields. The bag is put back at the end. --}}
@php
    $before = view()->shared('errors');
    view()->share('errors', (new \Illuminate\Support\ViewErrorBag)->put('default', new \Illuminate\Support\MessageBag(['title' => ['Enter a title'], 'slug' => ['Enter a web address']])));
@endphp
<div class="max-w-xl space-y-4 p-6">
    <p class="text-sm text-ink-muted">Save with the fields empty: a box lists each field to fix. A link shows the field, even in a closed section.</p>
    <x-ispa::form layout="vertical" method="post" action="#" error-summary x-on:submit.prevent>
        <x-ispa::form-item label="Title" name="title"><x-ispa::input name="title" data-testid="title" /></x-ispa::form-item>
        <x-ispa::form-item label="Email" name="email"><x-ispa::input name="email" type="email" data-testid="email" /></x-ispa::form-item>
        <x-ispa::collapse class="mb-6">
            <x-ispa::collapse-panel key="more" header="More options">
                <x-ispa::form-item label="Web address" name="slug"><x-ispa::input name="slug" data-testid="slug" /></x-ispa::form-item>
            </x-ispa::collapse-panel>
        </x-ispa::collapse>
        <x-ispa::button native-type="submit" variant="primary" size="base" data-testid="save">Save</x-ispa::button>
    </x-ispa::form>
</div>
@php view()->share('errors', $before); @endphp
