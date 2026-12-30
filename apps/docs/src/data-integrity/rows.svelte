<script lang="ts">
  import { IForm, IInputNumber, ISelect, ISwitch } from '@ispa-tech/element-svelte'
  import { rows as first, SHELVES } from './books.ts'
  import { modelIs, send } from './record.ts'

  let rows = $state(first())
  modelIs(() => ({ rows }))
</script>

<IForm aria-label="Rows" onsubmit={(event: SubmitEvent) => (event.preventDefault(), void send({ rows }))}>
  <p><button type="submit">Save</button> <button type="button" onclick={() => rows.unshift(rows.pop()!)}>Last first</button> <button type="button" onclick={() => rows.shift()}>Remove first</button></p>
  {#each rows as row (row.id)}
    <div>
      <IInputNumber name="copies" aria-label={`Copies ${row.id}`} bind:value={row.copies} />
      <ISelect name="shelf" aria-label={`Shelf ${row.id}`} options={SHELVES} showSearch bind:value={row.shelf} />
      <ISwitch aria-label={`Lent ${row.id}`} bind:checked={row.lent} />
    </div>
  {/each}
</IForm>
