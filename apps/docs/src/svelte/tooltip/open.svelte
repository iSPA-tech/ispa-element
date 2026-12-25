<script lang="ts">
  import { ITooltip } from '@ispa-tech/element-svelte'
</script>

{#snippet hint()}Copy the link to this post{/snippet}

<div class="p-6">
  <!-- A fixed anchor: the tooltip stands in the same place on a page with and without Tailwind. -->
  <ITooltip open placement="bottom-start" title={hint}>
    <div style="position: fixed; left: 24px; top: 24px; width: 80px; height: 32px"></div>
  </ITooltip>
</div>
