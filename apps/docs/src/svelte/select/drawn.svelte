<script lang="ts">
  import { ISelect } from '@ispa-tech/element-svelte'

  const statuses = [
    { value: 'draft', label: 'Bản nháp' },
    { value: 'review', label: 'Chờ duyệt' },
    { value: 'published', label: 'Đã đăng' },
    { value: 'archived', label: 'Lưu trữ', disabled: true },
  ]
  const cities = [
    { label: 'Miền Bắc', options: [{ value: '1', label: 'Hà Nội' }, { value: '2', label: 'Hải Phòng' }] },
    { label: 'Miền Nam', options: [{ value: '3', label: 'Cần Thơ' }, { value: '4', label: 'Sài Gòn' }] },
  ]
  const weekdays = [
    { value: 'mon', label: 'Thứ hai' },
    { value: 'tue', label: 'Thứ ba' },
    { value: 'wed', label: 'Thứ tư' },
    { value: 'thu', label: 'Thứ năm' },
  ]
  let status = $state('review')
  let city = $state('')
  let days = $state(['mon'])
</script>

<div class="max-w-xl space-y-6 p-6">
  <section class="space-y-2" aria-labelledby="select-single">
    <h2 id="select-single" class="text-sm font-semibold">One value, with clear</h2>
    <ISelect bind:value={status} options={[{ value: '', label: 'Trạng thái' }, ...statuses]} allowClear name="status" aria-label="Status" data-testid="status" style="width: 224px" />
    <p class="text-sm text-ink-muted" data-testid="status-value">Status: {status}</p>
  </section>

  <section class="space-y-2" aria-labelledby="select-search">
    <h2 id="select-search" class="text-sm font-semibold">Search, with options in groups</h2>
    <ISelect bind:value={city} options={cities} showSearch placeholder="Chọn thành phố" name="city" aria-label="City" data-testid="city" style="width: 224px" />
    <p class="text-sm text-ink-muted" data-testid="city-value">City: {city}</p>
  </section>

  <section class="space-y-2" aria-labelledby="select-multiple">
    <h2 id="select-multiple" class="text-sm font-semibold">Several values</h2>
    <ISelect multiple bind:value={days} options={weekdays} showSearch placeholder="Ngày" name="days" aria-label="Days" data-testid="days" style="width: 320px" />
    <p class="text-sm text-ink-muted" data-testid="days-value">Days: {days.join(', ')}</p>
  </section>

  <section class="space-y-2" aria-labelledby="select-states">
    <h2 id="select-states" class="text-sm font-semibold">States</h2>
    <div class="flex flex-wrap gap-2">
      <ISelect value="draft" options={statuses} disabled aria-label="Disabled" style="width: 160px" />
      <ISelect value="draft" options={statuses} status="error" aria-label="With an error" style="width: 160px" />
    </div>
  </section>
</div>
