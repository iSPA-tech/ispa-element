{{-- A page for packages/gate/src/stacked-modal.spec.ts, not an example: modal A opens modal B, and the OK of B waits. --}}
<script>
  {
    const waiting = []
    const send = (name, id) => window.dispatchEvent(new CustomEvent(`ispa-dialog-${name}`, { detail: { id } }))
    const set = (id) => (open) => send(open ? 'open' : 'close', id)
    Object.assign(window, {
      hold: () => new Promise((fulfil, reject) => waiting.push({ fulfil, reject })),
      // The test answers the oldest OK of B that still waits.
      answerOk: () => waiting.shift().fulfil(),
      rejectOk: () => waiting.shift().reject(new Error('Not saved')),
      setA: set('a'),
      setB: set('b'),
      // `order` says which one is closed first.
      closeBoth: () => (new URLSearchParams(location.search).get('order') === 'ba' ? ['b', 'a'] : ['a', 'b']).forEach((id) => send('close', id)),
      unmount: () => document.querySelector('#dialogs').remove(),
    })
  }
</script>
<div x-data="{ oks: 0, presses: 0 }">
  <button type="button" x-on:click="$dispatch('ispa-dialog-open', { id: 'a' })">Open A</button>
  <button type="button" x-on:click="presses++">Count</button>
  <p>Pressed: <span data-testid="presses" x-text="presses">0</span></p>
  <p>OK of B: <output x-text="oks">0</output></p>
  <div id="dialogs">
    <x-ispa::modal id="a" title="Modal A">
      <input aria-label="Name">
      <button type="button" x-on:click="$dispatch('ispa-dialog-open', { id: 'b' })">Open B</button>
      <button type="button" x-on:click="$ispaConfirm({ title: 'Discard?' }).then((yes) => yes && setA(false))">Discard</button>
    </x-ispa::modal>
    <x-ispa::modal id="b" title="Modal B" x-on:ispa-ok="oks++; $event.detail.wait(hold())">
      <input aria-label="Reason">
    </x-ispa::modal>
  </div>
</div>
