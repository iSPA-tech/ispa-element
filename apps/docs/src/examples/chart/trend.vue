<script setup lang="ts">
import { ref } from 'vue'

const days = ['01/11', '02/11', '03/11', '04/11', '05/11', '06/11', '07/11', '08/11', '09/11', '10/11', '11/11', '12/11', '13/11', '14/11']
const week1 = [320, 410, 380, 520, 610, 480, 450, 530, 620, 700, 660, 590, 640, 720]
const week2 = [210, 260, 240, 310, 330, 300, 280, 350, 390, 420, 400, 380, 410, 460]
const views = ref(week1)

const total = (list: number[]) => list.reduce((sum, n) => sum + n, 0).toLocaleString('en-US')
</script>

<template>
  <div class="space-y-6 p-6">
    <i-box>
      <h2 class="text-sm font-semibold">Page views, last 14 days</h2>
      <p class="text-sm text-ink-muted">{{ total(views) }} views in total. One series: no legend.</p>
      <i-chart type="trend" :series="[{ name: 'Page views', data: views }]" :categories="days" />
      <div class="flex flex-wrap gap-2">
        <i-button @click="views = views === week1 ? week2 : week1">Switch period</i-button>
      </div>
    </i-box>

    <i-box>
      <h2 class="text-sm font-semibold">Visitors and sign-ups</h2>
      <p class="text-sm text-ink-muted">Two series take chart slots 1 and 2, and the legend appears.</p>
      <i-chart
        type="trend"
        :series="[
          { name: 'Visitors', data: week1 },
          { name: 'Sign-ups', data: week2 },
        ]"
        :categories="days"
      />
    </i-box>
  </div>
</template>
