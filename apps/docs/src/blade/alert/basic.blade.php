<div class="max-w-2xl space-y-6 p-6">
    <section aria-labelledby="alert-variants">
        <h2 id="alert-variants" class="mb-2 text-sm font-semibold">Variants</h2>
        <x-ispa::alert>Maintenance is planned for Sunday at 02:00.</x-ispa::alert>
        <x-ispa::alert variant="info">A new version of the editor is available.</x-ispa::alert>
        <x-ispa::alert variant="success">Your changes are saved.</x-ispa::alert>
        <x-ispa::alert variant="warning">Your plan reaches its storage limit in 3 days.</x-ispa::alert>
        <x-ispa::alert variant="danger">The payment failed. Update the card to keep the site online.</x-ispa::alert>
    </section>

    <section aria-labelledby="alert-title">
        <h2 id="alert-title" class="mb-2 text-sm font-semibold">Title and accent</h2>
        <x-ispa::alert variant="danger" accent title="You do not have permission to open this page">
            Ask an administrator for the "Manage users" permission, then
            <a class="font-medium underline" href="/blade/button/basic.html">go back to the buttons</a>.
        </x-ispa::alert>
        <x-ispa::alert variant="warning" accent>An accent alert without a title.</x-ispa::alert>
    </section>

    <section aria-labelledby="alert-dismiss" x-data="{ saved: true }">
        <h2 id="alert-dismiss" class="mb-2 text-sm font-semibold">Dismissible</h2>
        <x-ispa::alert x-model="saved" variant="success" dismissible title="Password changed">
            Use the new password the next time you sign in.
        </x-ispa::alert>
        <template x-if="!saved">
            <x-ispa::button x-on:click="saved = true">Show the message again</x-ispa::button>
        </template>
    </section>
</div>
