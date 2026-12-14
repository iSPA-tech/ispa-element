<div class="space-y-6 p-6" x-data="{ log: 'Nothing yet' }">
    <section class="space-y-2" aria-labelledby="drawer-basic">
        <h2 id="drawer-basic" class="text-sm font-semibold">Edit in a panel from the right</h2>
        <p class="text-sm text-ink-muted">The close button, Escape and the dark area all raise close; the page can cancel it to keep the drawer open.</p>
        <div class="flex flex-wrap items-center gap-3">
            <x-ispa::button x-on:click="$dispatch('ispa-dialog-open', { id: 'edit-drawer' })">Edit post</x-ispa::button>
            <x-ispa::button x-on:click="$dispatch('ispa-dialog-open', { id: 'nav-drawer' })">Navigation</x-ispa::button>
            <x-ispa::button x-on:click="$dispatch('ispa-dialog-open', { id: 'activity-drawer' })">Activity</x-ispa::button>
        </div>
        <p class="text-sm text-ink-muted" data-testid="log" x-text="`Last event: ${log}`">Last event: Nothing yet</p>

        <x-ispa::drawer id="edit-drawer" title="Edit post" :width="480" x-on:ispa-close="log = 'Edit closed'" x-on:ispa-after-close="log = 'Edit settled'">
            <label class="block text-sm" for="post-title">Title</label>
            <x-ispa::input id="post-title" name="title" value="Spring retreat" />
            <x-slot:extra>
                <x-ispa::button size="xs" x-on:click="log = 'Help clicked'">Help</x-ispa::button>
            </x-slot:extra>
            <x-slot:footer>
                <div class="flex justify-end gap-2">
                    <x-ispa::button size="base" x-on:click="$dispatch('ispa-dialog-close', { id: 'edit-drawer' })">Cancel</x-ispa::button>
                    <x-ispa::button size="base" variant="primary" x-on:click="log = 'Saved'; $dispatch('ispa-dialog-close', { id: 'edit-drawer' })">Save</x-ispa::button>
                </div>
            </x-slot:footer>
        </x-ispa::drawer>

        <x-ispa::drawer id="nav-drawer" title="Navigation" placement="left" :width="280" :mask-closable="false">
            <ul class="space-y-2 text-sm"><li>Posts</li><li>Media</li><li>Settings</li></ul>
        </x-ispa::drawer>

        <x-ispa::drawer id="activity-drawer" title="Activity" placement="bottom" :height="260" :keyboard="false">
            <p class="text-sm">Escape does not close this one; use the close button.</p>
        </x-ispa::drawer>
    </section>
</div>
