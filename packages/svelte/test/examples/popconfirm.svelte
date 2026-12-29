<script lang="ts">
  import { IButton, IPopconfirm } from '@ispa-tech/element-svelte'

  let deleted = $state(false)
  // OK is busy until the promise settles. When it fails, the press on the button goes no further.
  const remove = async () => {
    deleted = true
  }
</script>

<IPopconfirm title="Delete this tag?" okText="Delete" danger onconfirm={remove}>
  <IButton danger>{deleted ? 'Deleted' : 'Delete'}</IButton>
</IPopconfirm>
