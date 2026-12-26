<script lang="ts">
  import { IButton } from '@ispa-tech/element-svelte'

  let loading = $state(false)
</script>

<form action="/behaviour-sent" target="sink">
  <input name="title" aria-label="Title" />
  <IButton type="submit">Draft</IButton>
  <IButton type="submit" {loading} onclick={() => (loading = true)}>Publish</IButton>
</form>
<button type="button" onclick={() => (loading = true)}>Start loading</button>
<button type="button" onclick={() => (loading = false)}>Stop loading</button>
