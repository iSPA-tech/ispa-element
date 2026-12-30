<script lang="ts">
  import { IChipGroup, IForm, ITree, type ITreeItem } from '@ispa-tech/element-svelte'
  import { KINDS, LOADED, NODES, SAVED } from './later.ts'
  import { modelIs, send } from './record.ts'

  const items = (list: Array<Record<string, unknown>>) => list.map((node) => ({ ...node, lazy: node.key === 'a' && !node.children })) as unknown as ITreeItem[]
  let nodes = $state.raw(items(NODES))
  let rights = $state([...SAVED.rights])
  let kinds = $state<Array<string | number>>([...SAVED.kinds])
  modelIs(() => ({ rights, kinds }))
</script>

<IForm aria-label="Role" onsubmit={(event: SubmitEvent) => (event.preventDefault(), void send({ rights, kinds }))}>
  <p><button type="submit">Save</button></p>
  <ITree items={nodes} bind:checked={rights} loadData={async () => void (nodes = items(LOADED))} checkable aria-label="Rights" />
  <IChipGroup bind:value={kinds} options={KINDS} multiple name="kinds" label="Kinds" />
</IForm>
