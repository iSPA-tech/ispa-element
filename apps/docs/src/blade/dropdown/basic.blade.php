<div class="space-y-6 p-6" x-data="{ log: 'Nothing yet', isOpen: false }">
    <section class="space-y-2" aria-labelledby="dropdown-basic">
        <h2 id="dropdown-basic" class="text-sm font-semibold">Menu opened by a click</h2>
        <p class="text-sm text-ink-muted">A mouse click keeps the focus on the button. Enter, Space or ArrowDown opens it and focuses the first item.</p>
        <div class="pt-2">
            <x-ispa::dropdown :trigger="['click']" placement="bottomRight">
                <x-ispa::button>Actions</x-ispa::button>
                <x-slot:overlay>
                    <x-ispa::menu x-on:menu-click="log = 'Chose ' + $event.detail.key">
                        <x-ispa::menu-item key="edit">Edit</x-ispa::menu-item>
                        <x-ispa::menu-item key="copy" disabled>Copy</x-ispa::menu-item>
                        <x-ispa::menu-divider />
                        <x-ispa::menu-item key="remove" danger>Delete</x-ispa::menu-item>
                    </x-ispa::menu>
                </x-slot:overlay>
            </x-ispa::dropdown>
        </div>
        <p class="text-sm text-ink-muted" data-testid="log">Last choice: <span x-text="log">Nothing yet</span></p>
    </section>

    <section class="space-y-2" aria-labelledby="dropdown-hover">
        <h2 id="dropdown-hover" class="text-sm font-semibold">Hover, and controlled</h2>
        <div class="flex flex-wrap items-center gap-3 pt-2">
            <x-ispa::dropdown>
                <x-ispa::button>Hover me</x-ispa::button>
                <x-slot:overlay>
                    <x-ispa::menu x-on:menu-click="log = 'Chose ' + $event.detail.key">
                        <x-ispa::menu-item key="one">One</x-ispa::menu-item>
                        <x-ispa::menu-item key="two">Two</x-ispa::menu-item>
                    </x-ispa::menu>
                </x-slot:overlay>
            </x-ispa::dropdown>
            <x-ispa::dropdown :trigger="['click']" x-model="isOpen">
                <x-ispa::button>Controlled</x-ispa::button>
                <x-slot:overlay>
                    <x-ispa::menu x-on:menu-click="log = 'Chose ' + $event.detail.key">
                        <x-ispa::menu-item key="alpha">Alpha</x-ispa::menu-item>
                    </x-ispa::menu>
                </x-slot:overlay>
            </x-ispa::dropdown>
            <span class="text-sm text-ink-muted" data-testid="state" x-text="isOpen ? 'open' : 'closed'">closed</span>
        </div>
    </section>

    <section class="space-y-2" aria-labelledby="dropdown-modal">
        <h2 id="dropdown-modal" class="text-sm font-semibold">Inside a modal dialog</h2>
        <p class="text-sm text-ink-muted">The panel stays inside the dialog, so it is drawn above the dialog's backdrop. Escape closes the menu first and the dialog second.</p>
        <x-ispa::button x-on:click="$refs.dialog.showModal()">Open the dialog</x-ispa::button>
        <dialog x-ref="dialog" class="m-auto w-96 max-w-[90vw] rounded-lg bg-surface p-6 text-ink shadow-lg backdrop:bg-black/40" aria-labelledby="dropdown-dialog-title">
            <h3 id="dropdown-dialog-title" class="text-base font-semibold">Post options</h3>
            <div class="flex items-center gap-3 pt-6">
                <x-ispa::dropdown :trigger="['click']">
                    <x-ispa::button>Dialog actions</x-ispa::button>
                    <x-slot:overlay>
                        <x-ispa::menu x-on:menu-click="log = 'Dialog chose ' + $event.detail.key">
                            <x-ispa::menu-item key="rename">Rename</x-ispa::menu-item>
                            <x-ispa::menu-item key="archive">Archive</x-ispa::menu-item>
                        </x-ispa::menu>
                    </x-slot:overlay>
                </x-ispa::dropdown>
                <x-ispa::button x-on:click="$refs.dialog.close()">Close the dialog</x-ispa::button>
            </div>
        </dialog>
    </section>
</div>
