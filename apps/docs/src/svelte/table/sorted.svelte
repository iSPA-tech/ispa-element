<script lang="ts">
  import { ITable, ITag, type ITableColumn } from '@ispa-tech/element-svelte'

  const columns: ITableColumn[] = [
    { key: 'parish', title: 'Parish', dataIndex: 'parish', sorter: (a, b) => a.parish.localeCompare(b.parish, 'vi') },
    { key: 'deanery', title: 'Deanery', dataIndex: 'deanery', sorter: (a, b) => a.deanery.localeCompare(b.deanery, 'vi') },
    { key: 'members', title: 'Members', dataIndex: 'members', align: 'right', sorter: (a, b) => a.members - b.members },
    { key: 'status', title: 'Status', dataIndex: 'status' },
  ]
  const deaneries = ['Northgate', 'Riverside', 'Eastside', 'Westfield', 'Northgate', 'Riverside']
  const rows = deaneries.map((deanery, i) => ({ key: i + 1, parish: `Parish ${i + 1}`, deanery, members: 120 + i * 37, status: i % 5 ? 'active' : 'draft' }))
  let chosen = $state<Array<string | number>>([])
  let log = $state('Nothing yet')
</script>

{#snippet cell(row: (typeof rows)[number], column: ITableColumn, value: unknown)}
  {#if column.key === 'status'}<ITag color={row.status === 'active' ? 'success' : 'default'}>{row.status}</ITag>{:else}{value}{/if}
{/snippet}

<div class="space-y-8 p-6">
  <section class="space-y-3" aria-labelledby="table-local">
    <h2 id="table-local" class="text-sm font-semibold">Sort and selection</h2>
    <ITable
      {columns}
      {cell}
      dataSource={rows}
      size="small"
      selectable
      pagination={false}
      bind:selected={chosen}
      rowLabel={(row) => `Select ${row.parish}`}
      onchange={(_page, _filters, { columnKey, order }) =>
        // The column of the boxes is the first one.
        (log = `column ${columns.findIndex((column) => column.key === columnKey) + 1} ${order === 'ascend' ? 'ascending' : order === 'descend' ? 'descending' : 'none'}`)}
    />
    <p class="text-sm text-ink-muted" data-testid="log">{log}</p>
    <p class="text-sm text-ink-muted" data-testid="chosen">{chosen.length} selected</p>
  </section>

  <section class="space-y-3" aria-labelledby="table-empty">
    <h2 id="table-empty" class="text-sm font-semibold">Empty, middle size</h2>
    <ITable columns={[{ key: 'deanery', title: 'Deanery' }, { key: 'members', title: 'Members' }]} size="middle" />
  </section>
</div>
