{{-- A page for packages/gate/src/behaviour.spec.ts, not an example: pickers with text and choices that are not the value yet, in a form. --}}
<div x-data>
  <form action="/behaviour-sent" target="sink">
    <p><button type="submit">Save</button> <button type="reset">Reset</button></p>
    <div><x-ispa::date-picker name="due" format="DD/MM/YYYY" model-value="2026-01-15" aria-label="Due" /></div>
    <div><x-ispa::range-picker name="stay" :show-time="['format' => 'HH:mm']" :model-value="['2026-01-10 08:00', '2026-01-20 17:00']" /></div>
    <p style="margin-top: 28rem">Plain text</p>
  </form>
</div>
{{-- The form is really sent, to this frame, so that the page stays. --}}
<iframe name="sink" title="Answer of the form" hidden></iframe>
