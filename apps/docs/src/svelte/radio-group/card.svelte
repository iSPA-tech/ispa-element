<script lang="ts">
  import { IRadioGroup } from '@ispa-tech/element-svelte'

  const plans = [
    { value: 'starter', label: 'Khởi đầu', description: 'Một website, hỗ trợ qua email.', extra: '99.000đ' },
    { value: 'pro', label: 'Chuyên nghiệp', description: 'Nhiều website và đội nhóm cùng làm việc.', extra: '299.000đ' },
    { value: 'agency', label: 'Đại lý', description: 'Đang tạm ngừng nhận đăng ký.', extra: '899.000đ', disabled: true },
  ]
  let plan = $state('pro')
</script>

<div class="max-w-2xl space-y-6 p-6">
  <section class="space-y-2" aria-labelledby="card-plans">
    <h2 id="card-plans" class="text-sm font-semibold">Cards in two columns</h2>
    <IRadioGroup look="card" cols={2} aria-labelledby="card-plans" name="plan" options={plans} bind:value={plan} />
    <p class="text-sm text-ink-muted" data-testid="plan">Plan: {plan}</p>
  </section>
</div>
