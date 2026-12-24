<script lang="ts">
  import { IPopover } from '@ispa-tech/element-svelte'
</script>

<div class="p-6">
  <!-- A fixed anchor: the panel stands in the same place on a page with and without Tailwind. -->
  <IPopover open trigger="click" title="Columns" content="Choose which columns the table shows.">
    <div style="position: fixed; left: 24px; top: 24px; width: 80px; height: 32px"></div>
  </IPopover>
</div>
