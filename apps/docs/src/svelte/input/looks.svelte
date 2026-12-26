<script lang="ts">
  import { IInput } from '@ispa-tech/element-svelte'
</script>

<div class="space-y-3 p-6">
  <IInput style="width: 320px" value="Amelia Carter" allowClear showCount maxlength={60} aria-label="Full name" />
  <IInput style="width: 320px" type="email" placeholder="name@example.com" aria-label="Email" />
  <IInput style="width: 320px" type="password" value="correct horse" aria-label="Password" />
  <IInput style="width: 320px" type="search" placeholder="Search posts" aria-label="Search posts" />
  <IInput style="width: 320px" size="lg" addonBefore="https://" addonAfter=".org" value="newschool" aria-label="Site address" />
  <IInput style="width: 320px" size="md" value="Cannot edit" disabled aria-label="Disabled" />
  <IInput style="width: 320px" size="sm" value="not-an-email" aria-label="With an error" status="error" />
  <IInput style="width: 320px" size="xs" status="warning" value="Almost full" aria-label="With a warning" />
</div>
