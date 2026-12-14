<div class="max-w-xl space-y-6 p-6">
    <section class="space-y-3" aria-labelledby="progress-line">
        <h2 id="progress-line" class="text-sm font-semibold">Line</h2>
        <x-ispa::progress :percent="35" aria-label="Upload" data-testid="upload" />
        <x-ispa::progress :percent="72" size="small" aria-label="Storage used" />
        <x-ispa::progress :percent="45" status="exception" aria-label="Import" />
        <x-ispa::progress :percent="60" stroke-color="warning" :show-info="false" aria-label="Quota" />
    </section>

    <section class="space-y-3" aria-labelledby="progress-circle">
        <h2 id="progress-circle" class="text-sm font-semibold">Circle</h2>
        <div class="flex flex-wrap items-center gap-6">
            <x-ispa::progress type="circle" :percent="35" aria-label="Upload, as a circle" />
            <x-ispa::progress type="circle" :percent="100" size="small" aria-label="Backup" />
            <x-ispa::progress type="circle" :percent="30" size="small" status="exception" aria-label="Sync" />
        </div>
    </section>
</div>
