<div class="max-w-xl space-y-8 p-6" x-data="{ result: 'Nothing submitted' }">
    <section aria-labelledby="form-vertical">
        <h2 id="form-vertical" class="mb-4 text-sm font-semibold">Vertical form</h2>
        {{-- On a real page the controller validates and `$errors` fills the messages; here the submit is only caught. --}}
        <x-ispa::form layout="vertical" method="post" action="#" x-on:submit.prevent="result = 'Saved'">
            <x-ispa::form-item label="Parish name" name="name" html-for="parish-name" required>
                <x-ispa::input id="parish-name" name="name" data-testid="name" />
            </x-ispa::form-item>
            <x-ispa::form-item label="Email" name="email" html-for="parish-email" extra="Used for the weekly newsletter.">
                <x-ispa::input id="parish-email" name="email" type="email" data-testid="email" />
            </x-ispa::form-item>
            <x-ispa::form-item label="City" name="address[city]" html-for="parish-city" required>
                <x-ispa::input id="parish-city" name="address[city]" data-testid="city" />
            </x-ispa::form-item>
            <x-ispa::button native-type="submit" variant="primary" size="base" data-testid="save">Save</x-ispa::button>
        </x-ispa::form>
        <p class="mt-3 text-sm text-ink-muted" data-testid="result" x-text="result">Nothing submitted</p>
    </section>

    <section aria-labelledby="form-horizontal">
        <h2 id="form-horizontal" class="mb-4 text-sm font-semibold">Horizontal and inline</h2>
        <x-ispa::form :label-col="['span' => 6]" :wrapper-col="['span' => 14]">
            <x-ispa::form-item label="Name" name="name" required><x-ispa::input name="name" /></x-ispa::form-item>
            <x-ispa::form-item :wrapper-col="['span' => 14, 'offset' => 6]"><x-ispa::button size="base">Cancel</x-ispa::button></x-ispa::form-item>
        </x-ispa::form>
        <x-ispa::form layout="inline" action="#">
            <x-ispa::form-item label="Keyword" name="keyword"><x-ispa::input name="keyword" /></x-ispa::form-item>
            <x-ispa::form-item><x-ispa::button size="base">Search</x-ispa::button></x-ispa::form-item>
        </x-ispa::form>
    </section>
</div>
