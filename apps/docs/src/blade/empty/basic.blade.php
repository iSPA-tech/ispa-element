<div class="grid max-w-3xl gap-4 p-6 sm:grid-cols-2">
    <x-ispa::box>
        <x-ispa::empty />
    </x-ispa::box>
    <x-ispa::box>
        <x-ispa::empty title="No posts yet" description="Write the first post, or import posts from another site.">
            <x-slot:action>
                <x-ispa::button variant="primary" size="md" href="/blade/button/basic.html">Write a post</x-ispa::button>
            </x-slot:action>
        </x-ispa::empty>
    </x-ispa::box>
</div>
