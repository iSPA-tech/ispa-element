<form class="max-w-md p-6" onsubmit="return false">
    <h2 class="text-lg font-semibold text-ink">Sections of the parish page</h2>
    <x-ispa::sortable-list name="order" class="mt-3">
        <x-ispa::sortable-list.item value="mass" label="Mass times">Mass times</x-ispa::sortable-list.item>
        <x-ispa::sortable-list.item value="feasts" label="Lễ Giáng Sinh">Lễ Giáng Sinh</x-ispa::sortable-list.item>
        <x-ispa::sortable-list.item value="contact" label="Contact">Contact</x-ispa::sortable-list.item>
        <x-ispa::sortable-list.item value="map" label="Map and directions">Map and directions</x-ispa::sortable-list.item>
    </x-ispa::sortable-list>
</form>
