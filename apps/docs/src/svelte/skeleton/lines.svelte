<script lang="ts">
  import { ISkeleton } from '@ispa-tech/element-svelte'

  const style = 'width: 400px; max-width: 100%'
</script>

<div class="max-w-xl space-y-6 p-6">
  <ISkeleton style={style} />
  <ISkeleton style={style} avatar lines={2} />
</div>
