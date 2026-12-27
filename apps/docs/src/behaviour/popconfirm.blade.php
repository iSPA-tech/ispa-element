{{-- A page for packages/gate/src/behaviour.spec.ts, not an example: <x-ispa::popconfirm> around the submit button of a form, with an OK that waits. --}}
<script>
  // The test answers the oldest OK that still waits.
  const waiting = []
  const hold = () => new Promise((fulfil, reject) => waiting.push({ fulfil, reject }))
  window.answerOk = () => waiting.shift().fulfil()
  window.rejectOk = () => waiting.shift().reject(new Error('Not deleted'))
</script>
<div x-data="{ oks: 0 }">
  <form action="/behaviour-sent" target="sink">
    <input name="title" aria-label="Title">
    <x-ispa::popconfirm title="Delete this post?" x-on:confirm="oks++; $event.detail.wait(hold())">
      <x-ispa::button native-type="submit">Delete</x-ispa::button>
    </x-ispa::popconfirm>
  </form>
  {{-- A destructive question, outside the form. --}}
  <x-ispa::popconfirm title="Remove this post?" ok-type="danger" x-on:confirm="oks++; $event.detail.wait(hold())">
    <x-ispa::button>Remove</x-ispa::button>
  </x-ispa::popconfirm>
  <p>OK answered: <output x-text="oks">0</output></p>
</div>
{{-- The form is really sent, to this frame, so that the page stays. --}}
<iframe name="sink" title="Answer of the form" hidden></iframe>
