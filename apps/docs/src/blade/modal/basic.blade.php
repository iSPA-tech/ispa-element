<div class="space-y-6 p-6" x-data="{ saved: 'Nothing yet', log: 'Nothing yet', picked: 'Nothing yet' }">
    <section class="space-y-2" aria-labelledby="modal-basic">
        <h2 id="modal-basic" class="text-sm font-semibold">Rename with OK and Cancel</h2>
        <p class="text-sm text-ink-muted">OK submits the form in the body. Escape, Cancel, the close button and the dark area all cancel. The link opens the same dialog; without JavaScript it goes to a page of its own.</p>
        <div class="flex flex-wrap items-center gap-3">
            <x-ispa::button x-on:click="$dispatch('ispa-dialog-open', { id: 'rename-modal' })">Rename tag</x-ispa::button>
            <x-ispa::button as="a" href="/tags/1/rename" x-on:click.prevent="$dispatch('ispa-dialog-open', { id: 'rename-modal' })">Rename on its own page</x-ispa::button>
            <span class="text-sm text-ink-muted" data-testid="saved" x-text="`Last result: ${saved}`">Last result: Nothing yet</span>
        </div>
        <x-ispa::modal id="rename-modal" title="Rename the tag" ok-text="Save" ok-form="rename-form" x-on:ispa-cancel="log = 'Rename cancelled'">
            <form id="rename-form" method="post" action="/tags/1/rename" x-on:submit.prevent="saved = `Saved ${$el.elements.tag.value}`; $dispatch('ispa-dialog-close', { id: 'rename-modal' })">
                <label class="block text-sm" for="tag-name">Name</label>
                <x-ispa::input id="tag-name" name="tag" value="Liturgy" />
            </form>
        </x-ispa::modal>
    </section>

    <section class="space-y-2" aria-labelledby="modal-options">
        <h2 id="modal-options" class="text-sm font-semibold">Centered, no footer, mask that does not close</h2>
        <div class="flex flex-wrap gap-3">
            <x-ispa::button x-on:click="$dispatch('ispa-dialog-open', { id: 'notice-modal' })">Centered notice</x-ispa::button>
            <x-ispa::button x-on:click="$dispatch('ispa-dialog-open', { id: 'pinned-modal' })">Pinned dialog</x-ispa::button>
        </div>
        <x-ispa::modal id="notice-modal" title="Maintenance tonight" centered :footer="false" :width="420">
            <p>The site is read-only from 22:00 to 23:00.</p>
        </x-ispa::modal>
        <x-ispa::modal id="pinned-modal" title="Pinned dialog" :mask-closable="false" :keyboard="false" ok-text="Understood">
            <p>Only the Understood button closes this one.</p>
        </x-ispa::modal>
    </section>

    <section class="space-y-2" aria-labelledby="modal-nested">
        <h2 id="modal-nested" class="text-sm font-semibold">A dropdown and a modal inside a modal</h2>
        <p class="text-sm text-ink-muted">Escape closes only the layer on top: the open menu first, then the second dialog, then the first.</p>
        <x-ispa::button x-on:click="$dispatch('ispa-dialog-open', { id: 'first-modal' })">Open first</x-ispa::button>
        <x-ispa::modal id="first-modal" title="First dialog" :footer="false">
            <p class="mb-3">The menu and the second dialog stack on top of this one.</p>
            <div class="flex flex-wrap items-center gap-3">
                <x-ispa::dropdown :trigger="['click']">
                    <x-ispa::button>Actions</x-ispa::button>
                    <x-slot:overlay>
                        <x-ispa::menu>
                            <x-ispa::menu-item x-on:click="picked = 'Edit'">Edit</x-ispa::menu-item>
                            <x-ispa::menu-item danger x-on:click="picked = 'Delete'">Delete</x-ispa::menu-item>
                        </x-ispa::menu>
                    </x-slot:overlay>
                </x-ispa::dropdown>
                <x-ispa::button x-on:click="$dispatch('ispa-dialog-open', { id: 'second-modal' })">Open second</x-ispa::button>
            </div>
            <p class="mt-3 text-sm text-ink-muted" data-testid="picked" x-text="`Picked: ${picked}`">Picked: Nothing yet</p>
            <x-ispa::modal id="second-modal" title="Second dialog" ok-text="Done">
                <p>On top of the first.</p>
            </x-ispa::modal>
        </x-ispa::modal>
        <p class="text-sm text-ink-muted" data-testid="log" x-text="`Last event: ${log}`">Last event: Nothing yet</p>
    </section>
</div>
