{{-- A page for packages/gate/src/data-integrity.spec.ts, not an example: rows of controls that the page moves and removes. --}}
@php($shelves = [['value' => 'a', 'label' => 'Shelf A'], ['value' => 'b', 'label' => 'Shelf B'], ['value' => 'c', 'label' => 'Shelf C']])
<x-ispa::form action="/data-integrity-sent" method="post" target="sink" aria-label="Rows" layout="vertical">
  <p><button type="submit">Save</button> <button type="button" data-last-first>Last first</button> <button type="button" data-remove-first>Remove first</button></p>
  <div data-rows>
    @foreach ([[1, 'a'], [2, 'b'], [3, 'c']] as $i => [$id, $shelf])
      <div>
        <input type="hidden" name="rows[{{ $i }}][id]" value="{{ $id }}">
        <x-ispa::input-number name="rows[{{ $i }}][copies]" aria-label="Copies {{ $id }}" :value="$id" />
        <x-ispa::select name="rows[{{ $i }}][shelf]" aria-label="Shelf {{ $id }}" :value="$shelf" :options="$shelves" show-search option-filter-prop="label" />
        <x-ispa::switch name="rows[{{ $i }}][lent]" aria-label="Lent {{ $id }}" />
      </div>
    @endforeach
  </div>
</x-ispa::form>
<script type="module" src="/src/data-integrity/rows-move.ts"></script>
