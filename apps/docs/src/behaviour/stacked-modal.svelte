<script lang="ts">
  import { IModal } from '@ispa-tech/element-svelte'
  import { expose, held, lowerFirst } from './stacked-modal.ts'

  const { hold, answerOk, rejectOk } = held()
  let a = $state(false)
  let b = $state(false)
  let mounted = $state(true)
  let presses = $state(0)
  let oks = $state(0)
  const save = () => {
    oks++
    return hold()
  }
  expose({ answerOk, rejectOk, setA: (open) => (a = open), setB: (open) => (b = open), closeBoth: () => (a = b = false), unmount: () => (mounted = false) })
  const order = lowerFirst() ? ['a', 'b'] : ['b', 'a']
</script>

<button type="button" onclick={() => (a = true)}>Open A</button>
<button type="button" onclick={() => presses++}>Count</button>
<p>Pressed: <span data-testid="presses">{presses}</span></p>
<p>OK of B: <output>{oks}</output></p>
{#if mounted}
  {#each order as name (name)}
    {#if name === 'a'}
      <IModal bind:open={a} title="Modal A">
        <input aria-label="Name" />
        <button type="button" onclick={() => (b = true)}>Open B</button>
      </IModal>
    {:else}
      <IModal bind:open={b} title="Modal B" onok={save}>
        <input aria-label="Reason" />
      </IModal>
    {/if}
  {/each}
{/if}
