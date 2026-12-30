{{-- A page for packages/gate/src/data-integrity.spec.ts, not an example: a list with filters that its own `reset` handler clears. --}}
<div x-data="{ copies: 5, score: 40, shelf: 'b', due: '2026-01-15', lent: true }">
  <x-ispa::form action="/data-integrity-sent" method="post" target="sink" aria-label="Filters" x-on:reset="copies = null; score = 0; shelf = null; due = null; lent = false">
    <div><button type="submit">Save</button> <button type="reset">Clear filters</button></div>
    <x-ispa::input-number name="copies" aria-label="Copies" x-model="copies" />
    <x-ispa::slider name="score" aria-label="Score" x-model="score" />
    <x-ispa::select name="shelf" aria-label="Shelf" :options="[['value' => 'a', 'label' => 'Shelf A'], ['value' => 'b', 'label' => 'Shelf B']]" x-model="shelf" />
    <x-ispa::date-picker name="due" aria-label="Due" format="DD/MM/YYYY" value-format="YYYY-MM-DD" x-model="due" />
    <x-ispa::switch name="lent" aria-label="Lent" x-model="lent" />
  </x-ispa::form>
</div>
