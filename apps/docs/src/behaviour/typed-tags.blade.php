{{-- A page for packages/gate/src/typed-tags.spec.ts, not an example: text that is typed in a select with tags and not entered. --}}
@php $options = [['label' => 'News', 'value' => 'news'], ['label' => 'Closed', 'value' => 'closed', 'disabled' => true]]; @endphp
<div x-data="{ sent: [], tags: ['old'], several: [] }">
  <form data-testid="plain" x-on:submit.prevent="sent.push(JSON.stringify(new FormData($el).getAll('tags[]')))">
    <x-ispa::select name="tags" mode="tags" aria-label="Tags" :options="$options" :value="['old']" :token-separators="[',']" x-model="tags" />
    <x-ispa::select name="several" mode="multiple" show-search aria-label="Several" :options="$options" x-model="several" />
    <button>Save</button>
  </form>
  <output data-testid="tags" x-text="JSON.stringify(tags)"></output>
  <output data-testid="several" x-text="JSON.stringify(several)"></output>
  <output data-testid="sent" x-text="sent.join(' ')"></output>
</div>
