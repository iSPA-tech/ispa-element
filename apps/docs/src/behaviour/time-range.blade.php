{{-- A page for packages/gate/src/behaviour.spec.ts, not an example: a time range that refuses an end before the start, in a form. --}}
<div x-data>
  <form action="/behaviour-sent" target="sink">
    <input name="title" aria-label="Title" value="Shift">
    <x-ispa::time-range-picker name="shift" format="HH:mm" value-format="HH:mm" :model-value="['08:00', '17:30']" :auto-swap="false" />
    <button type="submit">Save</button>
  </form>
</div>
{{-- The form is really sent, to this frame, so that the page stays. --}}
<iframe name="sink" title="Answer of the form" hidden></iframe>
