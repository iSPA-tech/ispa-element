<script lang="ts">
  import { IEditableText } from '@ispa-tech/element-svelte'

  let project = $state('Spring campaign')
  // A save that takes a moment, and refuses a name that contains "taken".
  const save = (value: string) => new Promise<string>((resolve) => setTimeout(() => resolve(value.includes('taken') ? 'That name is already taken' : ''), 400))
</script>

<div class="grid max-w-md gap-8 p-6">
  <div>
    <p class="text-xs font-medium text-ink-muted">Project</p>
    <IEditableText id="project" class="text-lg font-semibold text-ink" style="font-size: 18px; line-height: 28px; font-weight: 600; color: var(--color-ink)" name="project" bind:value={project} onsave={save} label="Project name" />
  </div>
  <div>
    <p class="text-xs font-medium text-ink-muted">Title with no save step</p>
    <IEditableText class="text-xl font-semibold text-ink" as="h2" name="title" placeholder="Untitled page" label="Page title" />
  </div>
</div>
