<script lang="ts">
  import { IBreadcrumb } from '@ispa-tech/element-svelte'

  const items = [
    { label: 'Home', href: '/' },
    { label: 'Đào tạo', href: '/dao-tao' },
    { label: 'Khóa học nền tảng', href: '/dao-tao/nen-tang' },
    { label: 'Bài 1: A long lesson title that must be cut with an ellipsis instead of pushing the page sideways' },
  ]
</script>

<div class="grid max-w-3xl gap-6 p-6">
  <IBreadcrumb items={items} />
  <IBreadcrumb items={items} separator="slash" />
  <IBreadcrumb items={items} label="Đường dẫn trang" />
</div>
