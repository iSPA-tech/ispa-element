{{-- A page for packages/gate/src/data-integrity.spec.ts, not an example: two forms of one page with the same field names. `two-forms-refused.html` is the page after the server refused the first. --}}
@php($kinds = [['value' => 'late', 'label' => 'Late'], ['value' => 'lost', 'label' => 'Lost']])
@foreach ([['First', 1, 'late'], ['Second', 2, 'lost']] as $i => [$reason, $copies, $kind])
  <x-ispa::form action="/data-integrity-sent" method="post" target="sink" layout="vertical" aria-label="Form {{ $i + 1 }}" send-once form-key="form-{{ $i + 1 }}">
    <x-ispa::form-item name="reason" label="Reason"><x-ispa::input name="reason" :value="$reason" required /></x-ispa::form-item>
    <x-ispa::form-item name="copies" label="Copies"><x-ispa::input-number name="copies" :value="$copies" /></x-ispa::form-item>
    <x-ispa::form-item name="kind" label="Kind"><x-ispa::radio-group name="kind" :options="$kinds" :model-value="$kind" /></x-ispa::form-item>
    <x-ispa::button native-type="submit">Save</x-ispa::button>
  </x-ispa::form>
@endforeach
