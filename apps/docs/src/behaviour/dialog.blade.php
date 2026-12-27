{{-- A page for packages/gate/src/behaviour.spec.ts, not an example: <x-ispa::modal> with an OK that waits, and one that does not. --}}
<script>
  // The test answers the oldest OK that still waits.
  const waiting = []
  const hold = () => new Promise((fulfil, reject) => waiting.push({ fulfil, reject }))
  window.answerOk = () => waiting.shift().fulfil()
  window.rejectOk = () => waiting.shift().reject(new Error('Not saved'))
</script>
<div x-data="{ oks: 0, cancels: 0 }">
  <button type="button" x-on:click="$dispatch('ispa-dialog-open', { id: 'waits' })">Open</button>
  <button type="button" x-on:click="$dispatch('ispa-dialog-open', { id: 'plain' })">Open plain</button>
  <p>OK pressed: <output x-text="oks">0</output></p>
  <p>Asked to close: <span data-testid="cancels" x-text="cancels">0</span></p>
  <x-ispa::modal id="waits" title="Rename" x-on:ispa-ok="oks++; $event.detail.wait(hold())" x-on:ispa-cancel="cancels++">Text</x-ispa::modal>
  <x-ispa::modal id="plain" title="Plain" x-on:ispa-ok="oks++">Text</x-ispa::modal>
</div>
