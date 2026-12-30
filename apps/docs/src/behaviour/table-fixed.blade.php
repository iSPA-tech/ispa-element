{{-- A page for packages/gate/src/table-fixed.spec.ts, not an example: a table that scrolls sideways with a fixed column on each side. --}}
@php
  $middle = array_map(fn ($title) => ['title' => $title, 'dataIndex' => strtolower($title), 'key' => $title, 'width' => 90, 'sorter' => true], ['Email', 'Phone', 'City', 'Team', 'Joined']);
  $columns = [['title' => 'Name', 'dataIndex' => 'name', 'key' => 'name', 'width' => 110, 'fixed' => 'left', 'sorter' => true], ...$middle, ['title' => 'Action', 'key' => 'action', 'width' => 90, 'fixed' => 'right']];
  $rows = array_map(fn ($id) => ['id' => $id, 'name' => "Person $id", 'email' => 'a', 'phone' => 'b', 'city' => 'c', 'team' => 'd', 'joined' => 'e'], [1, 2]);
@endphp
<button type="button">Before</button>
<x-ispa::table :columns="$columns" :data-source="$rows" row-key="id" :row-selection="true" :pagination="false" :scroll="['x' => 700]">
  @ispaCell('action')<button type="button">Edit {{ $record['id'] }}</button>@endIspaCell
</x-ispa::table>
<button type="button">After</button>
