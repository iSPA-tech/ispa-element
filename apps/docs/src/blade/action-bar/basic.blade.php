<div class="grid gap-3 p-6 pb-28" x-data="{ n: 0 }">
    <p class="text-sm/6 text-ink-muted">Pick one or more files and a bar with the next steps appears at the bottom.</p>
    <ul class="grid gap-2">
        @foreach (['Annual report.pdf', 'Brand guidelines.pdf', 'Price list.xlsx'] as $row)
        <li>
            <label class="flex items-center gap-3 text-sm text-ink">
                <input type="checkbox" value="{{ $row }}" class="size-4 rounded border-border-strong accent-primary" x-on:change="n += $event.target.checked ? 1 : -1; $dispatch('ispa-action-bar', { open: n > 0, count: n })" />
                {{ $row }}
            </label>
        </li>
        @endforeach
    </ul>
    <x-ispa::action-bar variant="bulk">
        <x-slot:actions>
            <button type="button" class="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-on-primary">Download</button>
            <button type="button" class="rounded-md px-3 py-1.5 text-sm font-medium text-ink inset-ring inset-ring-border-strong" x-on:click="n = 0; document.querySelectorAll('input[type=checkbox]').forEach((box) => { box.checked = false }); $dispatch('ispa-action-bar', { open: false, count: 0 })">Clear</button>
        </x-slot:actions>
    </x-ispa::action-bar>
</div>
