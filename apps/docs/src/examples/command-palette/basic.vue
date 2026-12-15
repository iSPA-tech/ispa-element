<script setup lang="ts">
import { ref } from 'vue'

const open = ref(false)
const chosen = ref('')
const items = [
  { id: 'home', label: 'Trang chủ', group: 'Điều hướng' },
  { id: 'courses', label: 'Khóa học', group: 'Điều hướng' },
  { id: 'train', label: 'Đào tạo nhân viên', group: 'Điều hướng', hint: 'Nhân sự' },
  { id: 'reports', label: 'Báo cáo doanh thu', group: 'Điều hướng' },
  { id: 'new-post', label: 'Viết bài mới', group: 'Thao tác' },
  { id: 'upload', label: 'Tải tệp lên', group: 'Thao tác' },
  { id: 'invite', label: 'Mời đồng nghiệp', group: 'Thao tác' },
  { id: 'export', label: 'Xuất dữ liệu', group: 'Thao tác' },
  { id: 'profile', label: 'Hồ sơ của tôi', group: 'Tài khoản' },
  { id: 'billing', label: 'Thanh toán và hóa đơn', group: 'Tài khoản' },
  { id: 'lang', label: 'Đổi ngôn ngữ', group: 'Tài khoản' },
  { id: 'logout', label: 'Đăng xuất', group: 'Tài khoản' }
]
</script>

<template>
  <div class="grid gap-3 p-6">
    <p class="text-sm/6 text-ink-muted">Press Ctrl or Cmd with K, or use the button.</p>
    <div>
      <button type="button" class="rounded-md px-3 py-1.5 text-sm font-medium text-ink inset-ring inset-ring-border-strong" @click="open = true">Open the palette</button>
    </div>
    <p class="m-0 text-sm text-ink-muted" data-testid="chosen">{{ chosen ? `Chosen: ${chosen}` : 'Nothing chosen yet' }}</p>
    <i-command-palette v-model="open" :items="items" @select="chosen = $event.label" />
  </div>
</template>
