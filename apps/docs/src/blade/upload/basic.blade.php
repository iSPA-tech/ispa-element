@php
    $existing = [
        ['name' => 'brochure.pdf', 'url' => '/files/brochure.pdf', 'value' => 'brochure.pdf'],
        ['name' => 'huge.png', 'status' => 'error', 'message' => 'File is too large'],
    ];
@endphp
{{-- The docs page is static, so the upload endpoint is a stand-in: XMLHttpRequest (which core's sendFile uses for progress) is replaced by a stub that answers `{ "path": "uploads/<name>" }` after a short wait, or a 413 for a file whose name starts with "fail". This page makes no other XHR. --}}
<div
    class="max-w-xl space-y-6 p-6"
    x-data="{
        photos: [],
        sheet: [],
        quick: [],
        names(list) { return list.map((f) => f.name + ' ' + (f.status ?? 'waiting')).join(', ') },
        init() {
            window.XMLHttpRequest = class {
                upload = {}
                open(method, url) { this.url = url }
                setRequestHeader() {}
                abort() { clearTimeout(this.timer); this.onabort?.() }
                send(body) {
                    const file = [...body.values()].find((v) => v instanceof File)
                    setTimeout(() => this.upload.onprogress?.({ lengthComputable: true, loaded: 40, total: 100 }), 150)
                    this.timer = setTimeout(() => {
                        const failed = file.name.startsWith('fail')
                        this.status = failed ? 413 : 200
                        this.responseText = JSON.stringify(failed ? { message: 'File is too large' } : { path: 'uploads/' + file.name })
                        this.onload?.()
                    }, 400)
                }
            }
        },
    }"
>
    <section class="space-y-2" aria-labelledby="up-drag">
        <h2 id="up-drag" class="text-sm font-semibold">Drop zone, with pictures</h2>
        <x-ispa::upload name="photos" dragger multiple action="/docs-api/upload" accept=".png,.txt" list-type="picture" :data="['folder' => 'images']" data-testid="photos" @change="photos = $event.detail.fileList">
            <p class="font-medium">Drop files here or press Enter to choose</p>
            <p class="text-xs text-ink-muted">PNG or text, one request each</p>
        </x-ispa::upload>
        <p class="text-sm text-ink-muted" data-testid="photos-value" x-text="'Photos: ' + names(photos)">Photos: </p>
    </section>

    <section class="space-y-2" aria-labelledby="up-import">
        <h2 id="up-import" class="text-sm font-semibold">A button, one file, kept in the form (no action)</h2>
        <x-ispa::upload name="sheet" :max-count="1" accept=".csv,.xlsx" data-testid="sheet" @change="sheet = $event.detail.fileList">
            <x-ispa::button>Select a file</x-ispa::button>
        </x-ispa::upload>
        <p class="text-sm text-ink-muted" data-testid="sheet-value" x-text="'Sheet: ' + names(sheet)">Sheet: </p>
    </section>

    <section class="space-y-2" aria-labelledby="up-existing">
        <h2 id="up-existing" class="text-sm font-semibold">Files that exist already</h2>
        <x-ispa::upload name="existing" :file-list="$existing" data-testid="existing">
            <x-ispa::button>Add another</x-ispa::button>
        </x-ispa::upload>
    </section>

    <section class="space-y-2" aria-labelledby="up-quick">
        <h2 id="up-quick" class="text-sm font-semibold">A button with no list</h2>
        <x-ispa::upload name="quick" action="/docs-api/upload" :show-upload-list="false" data-testid="quick" @change="quick = $event.detail.fileList">
            <x-ispa::button>Upload an image</x-ispa::button>
        </x-ispa::upload>
        <p class="text-sm text-ink-muted" data-testid="quick-value" x-text="'Quick: ' + names(quick)">Quick: </p>
    </section>
</div>
