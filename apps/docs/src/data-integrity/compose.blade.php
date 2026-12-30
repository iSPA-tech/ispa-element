{{-- A page for packages/gate/src/input-method.spec.ts, not an example. `asked` holds each text that a search hands to the page. --}}
@php($readers = [['value' => 'vuong', 'label' => 'Nguyễn Minh Vương'], ['value' => 'han', 'label' => 'Đặng Thị Ngọc Hân'], ['value' => 'street', 'label' => 'Đường Nguyễn Thị Minh Khai'], ['value' => 'library', 'label' => Normalizer::normalize('Thư viện Công giáo', Normalizer::FORM_D)]])
<div x-data x-init="Object.assign(window, { saved: [], asked: [], show: () => $dispatch('ispa-dialog-open', { id: 'dialog' }) })">
  <x-ispa::form action="/data-integrity-sent" method="post" target="sink" aria-label="Card" layout="vertical">
    <p><button type="submit">Save</button></p>
    <x-ispa::input name="title" aria-label="Title" show-count />
    <x-ispa::textarea name="note" aria-label="Note" show-count />
    <div><x-ispa::select name="reader" aria-label="Reader" :options="$readers" show-search option-filter-prop="label" /></div>
    <div><x-ispa::select name="tags" mode="tags" aria-label="Tags" :options="[]" /></div>
    <div><x-ispa::auto-complete name="author" aria-label="Author" :options="['Nguyễn Minh Vương']" :filter-option="false" x-on:search="window.asked.push($event.detail)" /></div>
  </x-ispa::form>
  <x-ispa::editable-text model-value="Thư viện" label="Shelf" x-on:ispa-editable-text-save="window.saved.push($event.detail.value)" />
  <x-ispa::modal id="dialog" title="Dialog"><input aria-label="Inside"></x-ispa::modal>
</div>
