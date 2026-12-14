@php($palette = ['magenta', 'red', 'volcano', 'orange', 'gold', 'lime', 'green', 'cyan', 'blue', 'geekblue', 'purple', 'pink'])
<div class="space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="tag-states">
        <h2 id="tag-states" class="text-sm font-semibold">States</h2>
        <div class="flex flex-wrap gap-y-2">
            <x-ispa::tag>Default</x-ispa::tag>
            <x-ispa::tag color="success">Published</x-ispa::tag>
            <x-ispa::tag color="processing">Sending</x-ispa::tag>
            <x-ispa::tag color="warning">Expires soon</x-ispa::tag>
            <x-ispa::tag color="error">Failed</x-ispa::tag>
            <x-ispa::tag color="success" :bordered="false">No border</x-ispa::tag>
        </div>
    </section>

    <section class="space-y-2" aria-labelledby="tag-palette">
        <h2 id="tag-palette" class="text-sm font-semibold">Palette names</h2>
        <div class="flex flex-wrap gap-y-2">
            @foreach ($palette as $name)
                <x-ispa::tag :color="$name">{{ $name }}</x-ispa::tag>
            @endforeach
        </div>
    </section>

    <section class="space-y-2" aria-labelledby="tag-custom">
        <h2 id="tag-custom" class="text-sm font-semibold">Custom colours</h2>
        <p class="text-sm text-ink-muted">The text is black or white, whichever reads better on the fill.</p>
        <div class="flex flex-wrap gap-y-2">
            <x-ispa::tag color="#1e3a8a">#1e3a8a</x-ispa::tag>
            <x-ispa::tag color="#ffd700">#ffd700</x-ispa::tag>
            <x-ispa::tag color="#22c55e">#22c55e</x-ispa::tag>
            <x-ispa::tag color="rgb(220, 38, 38)">rgb(220, 38, 38)</x-ispa::tag>
        </div>
    </section>

    <section class="space-y-2" aria-labelledby="tag-close" x-data="{ left: 3 }">
        <h2 id="tag-close" class="text-sm font-semibold">Closable</h2>
        <div class="flex flex-wrap gap-y-2">
            @foreach (['Draft', 'Needs review', 'Scheduled'] as $label)
                <x-ispa::tag color="blue" closable x-on:close="left--">{{ $label }}</x-ispa::tag>
            @endforeach
        </div>
        <p class="text-sm text-ink-muted" data-testid="left" x-text="`Tags left: ${left}`">Tags left: 3</p>
    </section>
</div>
