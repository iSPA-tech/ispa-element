@php
    // A small picture drawn inline, so the gate needs no network.
    $picture = 'data:image/svg+xml;utf8,'.rawurlencode('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#0e7490"/><circle cx="20" cy="16" r="7" fill="#e0f2fe"/><path d="M6 40c0-9 6-13 14-13s14 4 14 13z" fill="#e0f2fe"/></svg>');
    // Not an image: the browser reports a load error and the avatar shows its fallback.
    $broken = 'data:image/png;base64,AAAA';
@endphp
<div class="max-w-xl space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="av-sizes">
        <h2 id="av-sizes" class="text-sm font-semibold">Sizes: small, default, large and 72px</h2>
        <div class="flex items-center gap-3" data-testid="sizes">
            <x-ispa::avatar :src="$picture" alt="Small" size="small" />
            <x-ispa::avatar :src="$picture" alt="Default" />
            <x-ispa::avatar :src="$picture" alt="Large" size="large" />
            <x-ispa::avatar :src="$picture" alt="72 pixels" :size="72" />
        </div>
    </section>

    <section class="space-y-2" aria-labelledby="av-fallback">
        <h2 id="av-fallback" class="text-sm font-semibold">Without a picture, or when it fails</h2>
        <div class="flex items-center gap-3" data-testid="fallbacks">
            <x-ispa::avatar alt="Minh Vuong">MV</x-ispa::avatar>
            <x-ispa::avatar :src="$broken" alt="Broken picture">BP</x-ispa::avatar>
            <x-ispa::avatar />
            <x-ispa::avatar shape="square" :size="48">SQ</x-ispa::avatar>
            <x-ispa::avatar :size="64" alt="Large initials" />
        </div>
    </section>
</div>
