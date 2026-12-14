<!-- Ported from Lucian UX/UI Prompt #056 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#056 -->
<!-- Port: the lab page as an example of i-pricing-toggle, on the expressive motion preset. -->
<script setup lang="ts">
import { provide, ref } from 'vue'
import { ISPA_ELEMENT_CONFIG, useIspaConfig } from '@ispa-tech/element-vue'

// This example is Vietnamese: numbers are formatted for vi-VN and the component strings are translated.
// Prices are for illustration only.
const vi: Record<string, string> = {
  'ispa.pricing.cycle': 'Chu kỳ thanh toán',
  'ispa.pricing.monthly': 'Theo tháng',
  'ispa.pricing.yearly': 'Theo năm',
  'ispa.pricing.plans': 'Gói',
  'ispa.pricing.recommended': 'Nên chọn',
  'ispa.pricing.per_month': 'mỗi tháng',
  'ispa.pricing.per_year': 'mỗi năm',
}
provide(ISPA_ELEMENT_CONFIG, { ...useIspaConfig(), locale: () => 'vi-VN', t: (key, fallback) => vi[key] ?? fallback })

const plans = [
  { name: 'Cơ bản', hint: 'Một không gian làm việc', monthly: 199000, yearly: 166000, features: ['3 dự án', '40 mẫu cơ bản', 'Lưu lịch sử 7 ngày'] },
  {
    name: 'Pro',
    hint: 'Làm việc nhóm, lưu lịch sử không giới hạn',
    monthly: 399000,
    yearly: 333000,
    features: ['Không giới hạn dự án', 'Mời tối đa 10 người', 'Lưu lịch sử không giới hạn', 'Hỗ trợ ưu tiên'],
    recommended: true,
  },
]
const plan = ref(1)
const cycle = ref('monthly')
</script>

<template>
  <div class="flex justify-center p-4 sm:p-6" data-motion="expressive" lang="vi">
    <i-pricing-toggle v-model:plan="plan" v-model:cycle="cycle" :plans="plans" yearly-note="Tặng 2 tháng">
      <template #action="{ plan: chosen }">
        <i-button variant="primary" size="lg" block data-testid="start">Bắt đầu với gói {{ chosen.name }}</i-button>
      </template>
    </i-pricing-toggle>
  </div>
</template>
