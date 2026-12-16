<div class="flex max-w-xl flex-wrap items-center gap-3 p-6" x-data x-on:ispa-toggle-button-change="$event.target.dispatchEvent(new CustomEvent('ispa-toggle-button-set', { detail: { count: $event.detail.pressed ? 129 : 128 } }))">
    <x-ispa::toggle-button label="Like" :count="128" />
    <x-ispa::toggle-button label="Favourite" icon="star" size="md" :pressed="true" />
</div>
