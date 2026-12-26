<div class="space-y-6 p-6" x-data="{ isOpen: false }">
    <section class="space-y-2" aria-labelledby="popover-basic">
        <h2 id="popover-basic" class="text-sm font-semibold">Hover, click and focus</h2>
        <div class="flex flex-wrap items-center gap-3 pt-16">
            <x-ispa::popover trigger="hover" title="Columns" placement="bottomLeft">
                <x-slot:content>
                    <p>Choose which columns the table shows.</p>
                </x-slot:content>
                <x-ispa::button>Hover</x-ispa::button>
            </x-ispa::popover>
            <x-ispa::popover trigger="click" title="Filters" placement="bottomLeft" x-model="isOpen">
                <x-slot:content>
                    <div class="space-y-2">
                        <p>Only posts that are published.</p>
                        <x-ispa::button size="xs" x-on:click="isOpen = false">Close</x-ispa::button>
                    </div>
                </x-slot:content>
                <x-ispa::button>Click</x-ispa::button>
            </x-ispa::popover>
            <x-ispa::popover trigger="focus" placement="bottomLeft">
                <x-slot:content>
                    Shown while the field has the focus.
                </x-slot:content>
                <x-ispa::input class="w-48" placeholder="Focus me" aria-label="Focus me" />
            </x-ispa::popover>
            <span class="text-sm text-ink-muted" data-testid="state" x-text="isOpen ? 'open' : 'closed'">closed</span>
        </div>
    </section>
</div>
