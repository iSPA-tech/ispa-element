{{-- A page for packages/gate/src/data-integrity.spec.ts, not an example: one of each control in a form that is really sent, and sent once. No script of the page turns a button busy. --}}
@php($shelves = [['value' => 'a', 'label' => 'Shelf A'], ['value' => 'b', 'label' => 'Shelf B'], ['value' => 'c', 'label' => 'Shelf C']])
<x-ispa::form action="/data-integrity-sent" method="post" target="sink" aria-label="Book" layout="vertical" send-once>
  <div><x-ispa::button native-type="submit">Save</x-ispa::button> <button type="reset">Reset</button></div>
  <div><label>Title <input name="title" value="Dune"></label></div>
  <div><x-ispa::input-number name="copies" aria-label="Copies" :value="0" /></div>
  <div><x-ispa::switch name="lent" aria-label="Lent" /></div>
  <div><x-ispa::slider name="score" aria-label="Score" :value="20" /></div>
  <div><x-ispa::select name="shelf" aria-label="Shelf" value="b" :options="$shelves" show-search option-filter-prop="label" /></div>
  <x-ispa::date-picker name="due" aria-label="Due" format="DD/MM/YYYY" value-format="YYYY-MM-DD" value="2026-01-15" />
</x-ispa::form>
