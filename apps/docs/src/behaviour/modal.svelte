<script lang="ts">
  import { IModal } from '@ispa-tech/element-svelte'

  let open = $state(false)
  let presses = $state(0)
  const waiting: (() => void)[] = []
  const onok = () => {
    presses++
    return new Promise<void>((resolve) => waiting.push(resolve))
  }
  // The test answers the oldest OK that still waits, and opens or closes from a script.
  Object.assign(window, { answerOk: () => waiting.shift()!(), setOpen: (value: boolean) => (open = value) })
</script>

<button type="button" onclick={() => (open = true)}>Open</button>
<p>OK pressed: <output>{presses}</output></p>
<p>Bound value: <span data-testid="bound">{open}</span></p>
<IModal bind:open title="Rename" {onok}>Text</IModal>
