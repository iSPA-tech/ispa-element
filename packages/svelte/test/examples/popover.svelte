<script lang="ts">
  import { IButton, IPopover } from '@ispa-tech/element-svelte'
</script>

<IPopover id="filters" trigger="click" title="Filters" content="Only posts that are published.">
  <IButton popovertarget="filters">Filters</IButton>
</IPopover>
