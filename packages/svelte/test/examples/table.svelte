<script lang="ts">
  import { ITable } from '@ispa-tech/element-svelte'
  const columns = [{ key: 'name', title: 'Name', dataIndex: 'name' }]
  const rows = [{ id: 1, name: 'Ada' }, { id: 2, name: 'Grace' }]
</script>

<ITable {columns} dataSource={rows} rowKey="id" />
