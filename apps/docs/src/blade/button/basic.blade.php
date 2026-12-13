<div class="space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="button-variants">
        <h2 id="button-variants" class="text-sm font-semibold">Variants</h2>
        <div class="flex flex-wrap gap-2">
            <x-ispa::button>Default</x-ispa::button>
            <x-ispa::button variant="primary">Primary</x-ispa::button>
            <x-ispa::button variant="ghost">Ghost</x-ispa::button>
            <x-ispa::button variant="success">Success</x-ispa::button>
            <x-ispa::button variant="warning">Warning</x-ispa::button>
            <x-ispa::button variant="danger">Danger</x-ispa::button>
            <x-ispa::button variant="info">Info</x-ispa::button>
        </div>
    </section>

    <section class="space-y-2" aria-labelledby="button-sizes">
        <h2 id="button-sizes" class="text-sm font-semibold">Sizes and shapes</h2>
        <div class="flex flex-wrap items-center gap-2">
            <x-ispa::button size="xs">Extra small</x-ispa::button>
            <x-ispa::button size="sm">Small</x-ispa::button>
            <x-ispa::button size="md">Medium</x-ispa::button>
            <x-ispa::button size="lg">Large</x-ispa::button>
            <x-ispa::button size="md" shape="circle" variant="primary">Rounded</x-ispa::button>
        </div>
    </section>

    <section class="space-y-2" aria-labelledby="button-states">
        <h2 id="button-states" class="text-sm font-semibold">Link, loading and disabled</h2>
        <div class="flex flex-wrap items-center gap-2">
            <x-ispa::button variant="primary" size="md" href="/blade/box/basic.html">A link to the box example</x-ispa::button>
            <x-ispa::button size="md" loading>Saving</x-ispa::button>
            <x-ispa::button size="md" disabled>Not available</x-ispa::button>
            <x-ispa::button size="md" native-type="submit">
                <x-slot:left><span aria-hidden="true">+</span></x-slot:left>
                Add a post
            </x-ispa::button>
        </div>
        <x-ispa::button variant="primary" size="lg" block>Full width</x-ispa::button>
    </section>
</div>
