{{-- A page for packages/gate/src/data-integrity.spec.ts, not an example: a file that still goes up, and saved keys of nodes that load later. --}}
<x-ispa::form action="/data-integrity-sent" method="post" target="sink" aria-label="Not yet" layout="vertical" send-once>
  <div><x-ispa::button native-type="submit">Save</x-ispa::button></div>
  <x-ispa::form-item name="title" label="Title"><x-ispa::input name="title" value="Role" /></x-ispa::form-item>
  <x-ispa::upload name="files" action="/data-integrity-up" multiple aria-label="Files"><button type="button">Choose a file</button></x-ispa::upload>
  <x-ispa::tree name="rights" checkable load-url="/data-integrity-nodes" aria-label="Rights" :tree-data="[['key' => 'a', 'title' => 'Books'], ['key' => 'b', 'title' => 'Pages', 'isLeaf' => true]]" :checked-keys="['a1', 'c9']" />
</x-ispa::form>
