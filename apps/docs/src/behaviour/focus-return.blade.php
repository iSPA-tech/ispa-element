{{-- A page for packages/gate/src/focus-return.spec.ts, not an example: dialogs opened from panels that close, and one that closes as its area starts to load. --}}
<div x-data="{ loading: false, kind: new URLSearchParams(location.search).get('how') ?? 'spin' }" x-init="window.load = (on) => (loading = on)">
  <button type="button">Elsewhere</button>
  <x-ispa::dropdown :trigger="['click']">
    <button type="button">Menu</button>
    <x-slot:overlay>
      <x-ispa::menu x-on:menu-click="$event.detail.key === 'ask' ? $ispaConfirm({ title: 'Sure?' }) : $dispatch('ispa-dialog-open', { id: 'dialog' })">
        <x-ispa::menu-item key="open">Open dialog</x-ispa::menu-item>
        <x-ispa::menu-item key="ask">Ask</x-ispa::menu-item>
      </x-ispa::menu>
    </x-slot:overlay>
  </x-ispa::dropdown>
  <x-ispa::dropdown :trigger="['contextmenu']">
    <button type="button">Context</button>
    <x-slot:overlay>
      <x-ispa::menu x-on:menu-click="$dispatch('ispa-dialog-open', { id: 'dialog' })">
        <x-ispa::menu-item key="open">Open dialog</x-ispa::menu-item>
      </x-ispa::menu>
    </x-slot:overlay>
  </x-ispa::dropdown>
  <div x-data="{ panel: false }">
    <x-ispa::popover trigger="click" x-model="panel">
      <button type="button">Panel</button>
      <x-slot:content>
        <button type="button" x-on:click="panel = false; $dispatch('ispa-dialog-open', { id: 'dialog' })">Close and open</button>
        <button type="button" x-on:click="$dispatch('ispa-dialog-open', { id: 'dialog' })">Open over it</button>
      </x-slot:content>
    </x-ispa::popover>
  </div>
  <x-ispa::popconfirm title="Really?" x-on:confirm="$dispatch('ispa-dialog-open', { id: 'dialog' })">
    <button type="button">Question</button>
  </x-ispa::popconfirm>
  <section aria-label="Area">
    <div x-bind:inert="kind === 'spin' && loading">
      <template x-if="!(kind === 'removed' && loading)">
        <button type="button" x-bind:disabled="kind === 'disabled' && loading" x-on:click="$dispatch('ispa-dialog-open', { id: 'save' })">Inside</button>
      </template>
      <x-ispa::dropdown :trigger="['click']">
        <button type="button">Row menu</button>
        <x-slot:overlay>
          <x-ispa::menu x-on:menu-click="$dispatch('ispa-dialog-open', { id: 'save' })">
            <x-ispa::menu-item key="save">Save row</x-ispa::menu-item>
          </x-ispa::menu>
        </x-slot:overlay>
      </x-ispa::dropdown>
    </div>
  </section>
  {{-- Loading is a state of the server in Blade: a page that saves by itself writes the two attributes, as it does on a button. --}}
  <form x-init="window.busy = (on) => ['aria-busy', 'aria-disabled'].forEach((name) => on ? $el.querySelector('[role=switch]').setAttribute(name, 'true') : $el.querySelector('[role=switch]').removeAttribute(name))">
    <x-ispa::switch name="notify" title="Notify" text-on="Text on" text-off="Text off" x-on:change="window.busy(true)" />
    <x-ispa::switch name="rendered" title="Rendered" text-on="Rendered on" text-off="Rendered off" :model-value="true" :loading="true" />
  </form>
  <x-ispa::modal id="dialog" title="Dialog"><input aria-label="Name"></x-ispa::modal>
  <x-ispa::modal id="save" title="Save" x-on:ispa-ok="loading = true"><input aria-label="Reason"></x-ispa::modal>
</div>
