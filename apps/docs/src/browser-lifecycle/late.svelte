<!-- A saved record is there at once; its options, limits and nodes come later. -->
<script lang="ts">
  import { ICheckboxGroup, IChipGroup, IInput, IRadioGroup, ISelect, ISlider, ITextarea, ITree } from '@ispa-tech/element-svelte'

  const first = { select: 'b', many: ['b', 'a'], boxes: ['b', 'gone'], chip: 'b', chips: ['b', 'a'], radio: 'b', score: 500, notes: 'one\r\ntwo', title: 'one\ntwo', tree: ['q', 'p'] }
  let book = $state(structuredClone(first))
  let options = $state<Array<{ value: string; label: string }>>([])
  let max = $state(100)
  let items = $state<Array<{ key: string; title: string; children?: Array<{ key: string; title: string }> }>>([])
  Object.assign(window, {
    late: {
      first,
      now: () => $state.snapshot(book),
      come() {
        options = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]
        max = 1000
        items = [{ key: 'p', title: 'P', children: [{ key: 'c', title: 'C' }, { key: 'd', title: 'D' }] }, { key: 'q', title: 'Q' }]
      },
    },
  })
</script>

<form>
  <ISelect aria-label="Select" {options} bind:value={book.select} />
  <ISelect aria-label="Many" multiple {options} bind:value={book.many} />
  <ICheckboxGroup aria-label="Boxes" {options} bind:value={book.boxes} />
  <IChipGroup label="Chip" {options} bind:value={book.chip} />
  <IChipGroup label="Chips" multiple {options} bind:value={book.chips} />
  <IRadioGroup aria-label="Radio" {options} bind:value={book.radio} />
  <ISlider aria-label="Score" {max} bind:value={book.score} />
  <ITextarea aria-label="Notes" bind:value={book.notes} />
  <IInput aria-label="Title" bind:value={book.title} />
  <ITree aria-label="Places" checkable {items} bind:checked={book.tree} />
</form>
