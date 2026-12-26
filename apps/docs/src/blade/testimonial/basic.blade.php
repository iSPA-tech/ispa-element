<div class="grid grid-cols-[minmax(0,1fr)] gap-10 p-6">
    <section class="max-w-xl">
        <h2 class="mb-3 text-sm font-medium text-ink-muted">One card</h2>
        <x-ispa::testimonial quote="It cut our reporting time in half, and nobody had to learn a new tool." author="Linh Tran" role="Head of operations, Acme" avatar="data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2040%2040%27%3E%3Crect%20width%3D%2740%27%20height%3D%2740%27%20fill%3D%27%236366f1%27/%3E%3C/svg%3E" :rating="5" json-ld :item-reviewed="['name' => 'Acme Cloud', 'type' => 'SoftwareApplication']" />
    </section>
    <section>
        <h2 class="mb-3 text-sm font-medium text-ink-muted">In a carousel</h2>
        <x-ispa::carousel label="Reviews" :per-view="2">
            <x-ispa::carousel-item class="p-2"><x-ispa::testimonial quote="It cut our reporting time in half, and nobody had to learn a new tool." author="Linh Tran" role="Head of operations, Acme" avatar="data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2040%2040%27%3E%3Crect%20width%3D%2740%27%20height%3D%2740%27%20fill%3D%27%236366f1%27/%3E%3C/svg%3E" :rating="5" /></x-ispa::carousel-item>
            <x-ispa::carousel-item class="p-2"><x-ispa::testimonial quote="Setup took an afternoon. The pages load fast and the team can edit them without us." author="Minh Vuong" role="Founder, Globex" avatar="data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2040%2040%27%3E%3Crect%20width%3D%2740%27%20height%3D%2740%27%20fill%3D%27%230ea5e9%27/%3E%3C/svg%3E" :rating="4.5" /></x-ispa::carousel-item>
            <x-ispa::carousel-item class="p-2"><x-ispa::testimonial quote="Our support questions dropped the week we switched. The forms just work." author="Ha Nguyen" role="Marketing lead, Initech" avatar="data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2040%2040%27%3E%3Crect%20width%3D%2740%27%20height%3D%2740%27%20fill%3D%27%2310b981%27/%3E%3C/svg%3E" :rating="5" /></x-ispa::carousel-item>
        </x-ispa::carousel>
    </section>
</div>
