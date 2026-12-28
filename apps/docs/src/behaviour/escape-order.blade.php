{{-- A page for packages/gate/src/escape-order.spec.ts, not an example: panels, and a dialog that opens over them. --}}
<div x-data x-init="window.show = (open) => $dispatch(open ? 'ispa-dialog-open' : 'ispa-dialog-close', { id: 'dialog' })">
  <x-ispa::popover trigger="click">
    <button type="button">Panel</button>
    <x-slot:content><button type="button">In the panel</button></x-slot:content>
  </x-ispa::popover>
  <x-ispa::dropdown :trigger="['click']">
    <button type="button">Menu</button>
    <x-slot:overlay>
      <x-ispa::menu><x-ispa::menu-item key="one">Entry</x-ispa::menu-item></x-ispa::menu>
    </x-slot:overlay>
  </x-ispa::dropdown>
  <x-ispa::date-picker aria-label="Day" />
  <x-ispa::time-picker aria-label="Hour" />
  <p><button type="button">Hint</button></p>
  <x-ispa::modal id="dialog" title="Dialog"><input aria-label="Name"></x-ispa::modal>
</div>
