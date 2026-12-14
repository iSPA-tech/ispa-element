<div class="space-y-6 p-6">
    <section class="space-y-3" aria-labelledby="badge-count-corner">
        <h2 id="badge-count-corner" class="text-sm font-semibold">On a corner</h2>
        <div class="flex flex-wrap items-center gap-8 pt-2">
            <x-ispa::badge-count :count="8"><x-ispa::button size="md" aria-label="Inbox, unread">Inbox</x-ispa::button></x-ispa::badge-count>
            <x-ispa::badge-count :count="120"><x-ispa::button size="md">Comments</x-ispa::button></x-ispa::badge-count>
            <x-ispa::badge-count :count="1200" :overflow-count="999"><x-ispa::button size="md">Orders</x-ispa::button></x-ispa::badge-count>
            <x-ispa::badge-count :count="0" show-zero><x-ispa::button size="md">Drafts</x-ispa::button></x-ispa::badge-count>
            <x-ispa::badge-count dot><x-ispa::button size="md">Updates</x-ispa::button></x-ispa::badge-count>
        </div>
    </section>

    <section class="space-y-3" aria-labelledby="badge-count-inline">
        <h2 id="badge-count-inline" class="text-sm font-semibold">Alone, and as a status</h2>
        <div class="flex flex-wrap items-center gap-6">
            <span class="text-sm">Waiting <x-ispa::badge-count :count="5" /></span>
            <x-ispa::badge-count status="success" text="Enabled" />
            <x-ispa::badge-count status="processing" text="Running" />
            <x-ispa::badge-count status="warning" text="Degraded" />
            <x-ispa::badge-count status="error" text="Stopped" />
            <x-ispa::badge-count status="default" text="Off" />
        </div>
    </section>
</div>
