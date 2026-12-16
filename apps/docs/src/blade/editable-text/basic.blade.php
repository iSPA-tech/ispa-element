<div class="grid max-w-md gap-8 p-6">
    <div>
        <p class="text-xs font-medium text-ink-muted">Project</p>
        <x-ispa::editable-text model-value="Spring campaign" label="Project name" class="text-lg font-semibold text-ink" x-on:ispa-editable-text-save="$event.preventDefault(); const d = $event.detail; setTimeout(() => (d.value.includes('taken') ? d.done('That name is already taken') : d.done()), 400)" />
    </div>
    <div>
        <p class="text-xs font-medium text-ink-muted">Title with no save step</p>
        <x-ispa::editable-text label="Page title" as="h2" placeholder="Untitled page" class="text-xl font-semibold text-ink" />
    </div>
</div>
