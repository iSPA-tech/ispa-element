<script lang="ts">
  import { IButton, IModal } from '@ispa-tech/element-svelte'

  let open = $state(true)
</script>

{#snippet actions()}
  <!-- The margin around a button is the page's, so the foreign theme is told that there is none. -->
  <IButton size="base" onclick={() => (open = false)} style="margin: 0">Cancel</IButton>
  <IButton size="base" variant="primary" onclick={() => (open = false)} style="margin: 0">Save</IButton>
{/snippet}

<div class="p-6">
  <p class="text-sm">The page behind the dialog.</p>
  <IModal bind:open title="Rename the tag" style="width: 600px; height: 400px" footer={actions}>The content of the dialog.</IModal>
</div>
