@php
    $files = [
        ['key' => 'docs', 'title' => 'Documents', 'children' => [
            ['key' => 'docs/a', 'title' => 'Contract.pdf'],
            ['key' => 'docs/b', 'title' => 'Archive', 'children' => [['key' => 'docs/b/1', 'title' => '2025.zip']]],
            ['key' => 'docs/c', 'title' => 'Locked.pdf', 'disabled' => true],
        ]],
        ['key' => 'pics', 'title' => 'Pictures'],
    ];
    $provinces = [
        ['uuid' => 'p1', 'name' => 'Hanoi'],
        ['uuid' => 'p2', 'name' => 'Da Nang'],
    ];
@endphp
{{-- The docs page is static, so the districts come from a stand-in for the server: fetch() answers `/docs-api/districts` after a short wait. --}}
<div
    class="max-w-xl space-y-6 p-6"
    x-data="{
        selected: [],
        checked: [],
        loads: 0,
        init() {
            const real = window.fetch.bind(window)
            window.fetch = async (url, options) => {
                if (!String(url).startsWith('/docs-api/districts')) return real(url, options)
                this.loads++
                await new Promise((resolve) => setTimeout(resolve, 400))
                const key = new URL(String(url), location.href).searchParams.get('key')
                return new Response(JSON.stringify([{ uuid: key + '-1', name: 'District 1', isLeaf: true }, { uuid: key + '-2', name: 'District 2', isLeaf: true }]), { headers: { 'Content-Type': 'application/json' } })
            }
        },
    }"
>
    <section class="space-y-2" aria-labelledby="tree-select">
        <h2 id="tree-select" class="text-sm font-semibold">Select, with lines and block rows</h2>
        <x-ispa::tree :tree-data="$files" :default-expanded-keys="['docs']" show-line block-node aria-labelledby="tree-select" data-testid="files" @select="selected = $event.detail" />
        <p class="text-sm text-ink-muted" data-testid="selected-value" x-text="'Selected: ' + selected.join(', ')">Selected: </p>
    </section>

    <section class="space-y-2" aria-labelledby="tree-check">
        <h2 id="tree-check" class="text-sm font-semibold">Checkable, all open</h2>
        <x-ispa::tree :tree-data="$files" checkable name="paths" default-expand-all aria-labelledby="tree-check" data-testid="checks" @check="checked = $event.detail" />
        <p class="text-sm text-ink-muted" data-testid="checked-value" x-text="'Checked: ' + checked.join(', ')">Checked: </p>
    </section>

    <section class="space-y-2" aria-labelledby="tree-load">
        <h2 id="tree-load" class="text-sm font-semibold">Children load when a node opens</h2>
        <x-ispa::tree :tree-data="$provinces" :field-names="['key' => 'uuid', 'title' => 'name']" load-url="/docs-api/districts" aria-labelledby="tree-load" data-testid="load" />
        <p class="text-sm text-ink-muted" data-testid="load-calls" x-text="'Loads: ' + loads">Loads: 0</p>
    </section>
</div>
