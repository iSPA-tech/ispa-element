<script lang="ts">
  import { IModal } from '@ispa-tech/element-svelte'

  let open = $state(false)
  let presses = $state(0)
  let cancels = $state(0)
  const waiting: { fulfil: () => void; reject: (reason: Error) => void }[] = []
  const onok = () => {
    presses++
    return new Promise<void>((fulfil, reject) => waiting.push({ fulfil, reject }))
  }
  // The test answers the oldest OK that still waits, and opens or closes from a script.
  Object.assign(window, {
    answerOk: () => waiting.shift()!.fulfil(),
    rejectOk: () => waiting.shift()!.reject(new Error('Not saved')),
    setOpen: (value: boolean) => (open = value),
  })
</script>

<button type="button" onclick={() => (open = true)}>Open</button>
<p>OK pressed: <output>{presses}</output></p>
<p>Bound value: <span data-testid="bound">{open}</span></p>
<p>Asked to close: <span data-testid="cancels">{cancels}</span></p>
<IModal bind:open title="Rename" {onok} oncancel={() => cancels++}>Text</IModal>
