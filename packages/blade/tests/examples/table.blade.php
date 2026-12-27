<x-ispa::table row-key="id" :pagination="false"
    :columns="[['key' => 'name', 'title' => 'Name', 'dataIndex' => 'name']]"
    :data-source="[['id' => 1, 'name' => 'Ada'], ['id' => 2, 'name' => 'Grace']]" />
