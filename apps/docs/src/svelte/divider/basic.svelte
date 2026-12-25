<script lang="ts">
  import { IDivider } from '@ispa-tech/element-svelte'
</script>

<div class="max-w-xl p-6">
  <p class="text-sm text-ink-muted">A plain line between two blocks.</p>
  <IDivider />
  <p class="text-sm text-ink-muted">Text in the middle.</p>
  <IDivider>Or</IDivider>
  <p class="text-sm text-ink-muted">Text at the left, and a dashed line.</p>
  <IDivider orientation="left">Advanced settings</IDivider>
  <IDivider orientation="right" dashed>End of list</IDivider>
  <p class="text-sm"><a class="text-primary-ink underline" href="/?example=tag/basic">Edit</a><IDivider type="vertical" /><a class="text-primary-ink underline" href="/?example=tag/basic">Duplicate</a><IDivider type="vertical" /><a class="text-primary-ink underline" href="/?example=tag/basic">Archive</a></p>
</div>
