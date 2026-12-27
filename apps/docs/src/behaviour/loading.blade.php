{{-- A page for packages/gate/src/behaviour.spec.ts: the server rendered the submit button as loading, and no script of the page changes it. --}}
<form action="/behaviour-sent" target="sink">
  <input name="title" aria-label="Title">
  <x-ispa::button native-type="submit">Draft</x-ispa::button>
  <x-ispa::button native-type="submit" :loading="true">Publish</x-ispa::button>
</form>
<iframe name="sink" title="Answer of the form" hidden></iframe>
