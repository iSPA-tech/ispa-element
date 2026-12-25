<script lang="ts">
  import { IToggleButton } from '@ispa-tech/element-svelte'

  // The number is the page's own.
  let likes = $state(128)
</script>

<div class="flex max-w-xl flex-wrap items-center gap-3 p-6">
  <IToggleButton label="Like" count={likes} onchange={(pressed) => (likes += pressed ? 1 : -1)} data-testid="like" />
  <IToggleButton icon="star" size="md" pressed label="Favourite" />
</div>
