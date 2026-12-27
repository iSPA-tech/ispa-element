{{-- A page for packages/gate/src/behaviour.spec.ts, not an example: the form of the other adapters, drawn by <x-ispa::button> and rendered by Laravel. --}}
<div x-data="{ loading: false }">
  <form action="/behaviour-sent" target="sink">
    <input name="title" aria-label="Title">
    <x-ispa::button native-type="submit">Draft</x-ispa::button>
    <x-ispa::button native-type="submit" x-bind:aria-busy="loading ? 'true' : null" x-bind:aria-disabled="loading ? 'true' : null" x-on:click="loading = true">Publish</x-ispa::button>
  </form>
  <button type="button" x-on:click="loading = true">Start loading</button>
  <button type="button" x-on:click="loading = false">Stop loading</button>
</div>
{{-- The form is really sent, to this frame, so that the page stays. --}}
<iframe name="sink" title="Answer of the form" hidden></iframe>
