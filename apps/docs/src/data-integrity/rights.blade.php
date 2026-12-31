{{-- A page for packages/gate/src/tree-lazy.spec.ts, not an example: saved keys of nodes that load later, with and without their parents. --}}
@php($nodes = [['key' => 'books', 'title' => 'Books'], ['key' => 'pages', 'title' => 'Pages', 'isLeaf' => true]])
<form action="/data-integrity-sent" method="post" target="sink" aria-label="Role">
  <p><button type="submit">Save</button> <button type="reset">Reset</button></p>
  <x-ispa::tree name="rights" checkable load-url="/data-integrity-nodes" aria-label="Rights" :tree-data="$nodes" :checked-keys="['write', 'old']" :parent-keys="['write' => 'books']" />
  <x-ispa::tree name="unknown" checkable load-url="/data-integrity-nodes" aria-label="Unknown" :tree-data="$nodes" :checked-keys="['write', 'old']" />
</form>
