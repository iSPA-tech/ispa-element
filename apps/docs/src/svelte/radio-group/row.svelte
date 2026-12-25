<script lang="ts">
  import { IRadioGroup } from '@ispa-tech/element-svelte'

  let status = $state('draft')
</script>

<div class="max-w-xl space-y-6 p-6">
  <section class="space-y-2" aria-labelledby="radio-options">
    <h2 id="radio-options" class="text-sm font-semibold">Radios, one disabled</h2>
    <IRadioGroup
      aria-labelledby="radio-options"
      name="status"
      bind:value={status}
      options={[{ value: 'draft', label: 'Bản nháp', 'data-testid': 'draft' }, { value: 'review', label: 'Chờ duyệt', disabled: true }, { value: 'published', label: 'Đã đăng' }]}
    />
    <p class="text-sm text-ink-muted" data-testid="status">Status: {status}</p>
  </section>

  <section class="space-y-2" aria-labelledby="radio-column">
    <h2 id="radio-column" class="text-sm font-semibold">Under each other</h2>
    <IRadioGroup layout="column" aria-labelledby="radio-column" name="often" value="week" options={[{ value: 'week', label: 'Weekly' }, { value: 'month', label: 'Monthly' }]} />
  </section>

  <section class="space-y-2" aria-labelledby="radio-disabled">
    <h2 id="radio-disabled" class="text-sm font-semibold">Disabled</h2>
    <IRadioGroup aria-labelledby="radio-disabled" name="off" value="a" disabled options={[{ value: 'a' }, { value: 'b' }]} />
  </section>
</div>
