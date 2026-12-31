<script lang="ts">
  import { IForm, ITree } from '@ispa-tech/element-svelte'
  import { modelIs, send } from './record.ts'
  import { nodes, PARENTS, SAVED } from './rights.ts'

  let first = $state.raw(nodes(false))
  let second = $state.raw(nodes(false))
  let rights = $state([...SAVED])
  let unknown = $state([...SAVED])
  modelIs(() => ({ rights, unknown }))
</script>

<IForm aria-label="Role" onsubmit={(event: SubmitEvent) => (event.preventDefault(), void send({ rights, unknown }))}>
  <p><button type="submit">Save</button></p>
  <ITree items={first} bind:checked={rights} loadData={async () => void (first = nodes(true))} parentKeys={PARENTS} name="rights" checkable aria-label="Rights" />
  <ITree items={second} bind:checked={unknown} loadData={async () => void (second = nodes(true))} name="unknown" checkable aria-label="Unknown" />
</IForm>
