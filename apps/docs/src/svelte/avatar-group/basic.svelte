<script lang="ts">
  import { IAvatarGroup } from '@ispa-tech/element-svelte'

  const people = (...names: string[]) => names.map((name) => ({ name }))
</script>

<div class="flex max-w-xl flex-col items-start gap-6 p-6">
  <IAvatarGroup label="Assignees" items={people('Linh Tran', 'Minh Vuong', 'An Nguyen', 'Bao Le', 'Chi Pham', 'Dung Hoang')} />
  <IAvatarGroup label="Reviewers" size="large" items={people('Linh Tran', 'Minh Vuong', 'An Nguyen')} />
  <IAvatarGroup label="Watchers" size="small" max={2} items={people('Linh Tran', 'Minh Vuong', 'An Nguyen', 'Bao Le', 'Chi Pham', 'Dung Hoang')} />
</div>
