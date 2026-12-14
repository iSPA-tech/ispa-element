<div class="space-y-8 p-6">
    <section class="space-y-2" aria-labelledby="descriptions-plain">
        <h2 id="descriptions-plain" class="text-sm font-semibold">Plain, responsive columns</h2>
        <x-ispa::descriptions :column="['xs' => 1, 'sm' => 2, 'lg' => 3]">
            <x-ispa::descriptions-item label="Name">Nguyen Van Linh</x-ispa::descriptions-item>
            <x-ispa::descriptions-item label="City">Hue</x-ispa::descriptions-item>
            <x-ispa::descriptions-item label="Phone">0905 000 111</x-ispa::descriptions-item>
            <x-ispa::descriptions-item label="Address" :span="2">12 Le Loi, Phu Hoi ward, Hue city</x-ispa::descriptions-item>
            <x-ispa::descriptions-item>
                <x-slot:label>Status</x-slot:label>
                Active
            </x-ispa::descriptions-item>
        </x-ispa::descriptions>
    </section>

    <section class="space-y-2" aria-labelledby="descriptions-bordered">
        <h2 id="descriptions-bordered" class="text-sm font-semibold">Bordered, small</h2>
        <x-ispa::descriptions bordered size="small" :column="2">
            <x-ispa::descriptions-item label="Plan">Pro</x-ispa::descriptions-item>
            <x-ispa::descriptions-item label="Seats">10</x-ispa::descriptions-item>
            <x-ispa::descriptions-item label="Notes" :span="2">Billed yearly. The invoice is sent to the owner on the first of the month.</x-ispa::descriptions-item>
        </x-ispa::descriptions>
    </section>
</div>
