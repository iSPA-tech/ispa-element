{{-- A page for packages/gate/src/dialog-stack.spec.ts, not an example: a button opens dialog A, one in A opens B, one in B opens C. --}}
<script>
  {
    const send = (name, detail) => window.dispatchEvent(new CustomEvent(name, { detail }))
    Object.assign(window, {
      show: (...ids) => ids.forEach((id) => send('ispa-dialog-open', { id })),
      shut: (...ids) => ids.forEach((id) => send('ispa-dialog-close', { id })),
      drop: (id) => document.getElementById(id).remove(),
      bar: (open) => send('ispa-action-bar', { open }),
    })
  }
</script>
<div x-data>
  <section aria-label="Area"><button type="button" x-on:click="$dispatch('ispa-dialog-open', { id: 'a' })">Open A</button></section>
  <x-ispa::modal id="a" title="Dialog A"><input aria-label="Name"> <button type="button" x-on:click="$dispatch('ispa-dialog-open', { id: 'b' })">Open B</button></x-ispa::modal>
  <x-ispa::modal id="b" title="Dialog B">
    <input aria-label="Name"> <button type="button" x-on:click="$dispatch('ispa-dialog-open', { id: 'c' })">Open C</button>
    <x-ispa::popover trigger="click"><button type="button">Panel</button><x-slot:content><button type="button">In the panel</button></x-slot:content></x-ispa::popover>
    {{-- Without a search it is the list of the browser. --}}
    <x-ispa::select show-search aria-label="Colour" :options="[['label' => 'Red', 'value' => 'red'], ['label' => 'Blue', 'value' => 'blue']]" />
    <x-ispa::date-picker aria-label="Day" />
    <x-ispa::time-picker aria-label="Hour" />
  </x-ispa::modal>
  <x-ispa::modal id="c" title="Dialog C"><input aria-label="Name"></x-ispa::modal>
  <x-ispa::action-bar>
    <x-slot:actions><button type="button" x-on:click="bar(false)">Discard</button></x-slot:actions>
  </x-ispa::action-bar>
</div>
