<script lang="ts">
  import { IChipGroup } from '@ispa-tech/element-svelte'

  const places = [
    { value: 'church', label: 'Nhà thờ', count: 12 },
    { value: 'shrine', label: 'Đài Đức Mẹ', count: 4 },
    { value: 'chapel', label: 'Nhà nguyện' },
    { value: 'cathedral', label: 'Nhà thờ chính tòa', disabled: true },
  ]
  const deaneries = Array.from({ length: 10 }, (_, i) => ({ value: i, label: `Giáo hạt ${i + 1}` }))
  let types = $state(['church'])
  let sort = $state('near')
</script>

<div class="max-w-xl space-y-6 p-6">
  <form method="get" action="/search" class="space-y-4" onsubmit={(event) => event.preventDefault()}>
    <IChipGroup label="Loại địa điểm" multiple name="type" options={places} bind:value={types} />
    <IChipGroup label="Sắp xếp" size="sm" name="sort" options={[{ value: 'near', label: 'Gần tôi' }, { value: 'name', label: 'Tên A-Z' }]} bind:value={sort} />
    <button type="submit" class="min-h-11 rounded-md bg-primary px-4 text-sm text-on-primary">Lọc</button>
  </form>
  <IChipGroup label="Giáo hạt" hideLabel wrap={false} name="deanery" options={deaneries} value={0} />
  <p class="text-sm text-ink" data-testid="out">{types.join(',')} | {sort}</p>
</div>
