<script lang="ts">
  import { IDrawer } from '@ispa-tech/element-svelte'
</script>

<div class="p-6">
  <p class="text-sm">The page behind the drawer.</p>
  <IDrawer open title="Edit post" extra="Help" footer="Saved a minute ago" style="width: 600px; height: 400px">The content of the drawer.</IDrawer>
</div>
