<script lang="ts">
  import { IButton, IInput } from '@ispa-tech/element-svelte'

  const sizes = ['xs', 'sm', 'base', 'md', 'lg']
  let searched = $state('')
</script>

<div class="max-w-xl space-y-6 p-6">
  <section class="space-y-2" aria-labelledby="input-basic">
    <h2 id="input-basic" class="text-sm font-semibold">Text, with clear and count</h2>
    <IInput value="Amelia Carter" allowClear showCount maxlength={60} aria-label="Full name" data-testid="name" />
    <IInput type="email" placeholder="name@example.com" aria-label="Email" autocomplete="off" />
  </section>

  <section class="space-y-2" aria-labelledby="input-password">
    <h2 id="input-password" class="text-sm font-semibold">Password and search</h2>
    <IInput type="password" value="correct horse" aria-label="Password" autocomplete="new-password" data-testid="password" />
    <IInput type="search" allowClear placeholder="Search posts" aria-label="Search posts" data-testid="search" onsearch={(text) => (searched = text)} />
    <p class="text-sm text-ink-muted" data-testid="searched">Searched: {searched}</p>
  </section>

  <section class="space-y-2" aria-labelledby="input-addons">
    <h2 id="input-addons" class="text-sm font-semibold">Prefix, suffix and addons</h2>
    <IInput addonBefore="https://" addonAfter=".org" value="newschool" aria-label="Site address" />
    <IInput value="Hi there 👋" showCount aria-label="Short bio">
      {#snippet prefix()}<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12,5.5A3.5,3.5 0 0,1 15.5,9A3.5,3.5 0 0,1 12,12.5A3.5,3.5 0 0,1 8.5,9A3.5,3.5 0 0,1 12,5.5M5,8C5.56,8 6.08,8.15 6.53,8.42C6.38,9.85 6.8,11.27 7.66,12.38C7.16,13.34 6.16,14 5,14A3,3 0 0,1 2,11A3,3 0 0,1 5,8M19,8A3,3 0 0,1 22,11A3,3 0 0,1 19,14C17.84,14 16.84,13.34 16.34,12.38C17.2,11.27 17.62,9.85 17.47,8.42C17.92,8.15 18.44,8 19,8M5.5,18.25C5.5,16.18 8.41,14.5 12,14.5C15.59,14.5 18.5,16.18 18.5,18.25V20H5.5V18.25M0,20V18.5C0,17.11 1.89,15.94 4.45,15.6C3.86,16.28 3.5,17.22 3.5,18.25V20H0M24,20H20.5V18.25C20.5,17.22 20.14,16.28 19.55,15.6C22.11,15.94 24,17.11 24,18.5V20Z" /></svg>{/snippet}
      {#snippet suffix()}<span class="text-xs">optional</span>{/snippet}
    </IInput>
  </section>

  <section class="space-y-2" aria-labelledby="input-states">
    <h2 id="input-states" class="text-sm font-semibold">States</h2>
    <IInput value="Cannot edit" disabled aria-label="Disabled" />
    <IInput value="Read only" readonly aria-label="Read only" />
    <IInput value="not-an-email" aria-label="With an error" status="error" aria-describedby="input-error" />
    <p id="input-error" class="text-xs text-danger-ink">Enter a valid email address.</p>
    <IInput value="Almost full" status="warning" aria-label="With a warning" />
  </section>

  <section class="space-y-2" aria-labelledby="input-sizes">
    <h2 id="input-sizes" class="text-sm font-semibold">Sizes, level with the buttons</h2>
    {#each sizes as size}
      <div class="flex items-center gap-2" data-row={size}>
        <IInput size={size} style="width: 160px" value={size} aria-label={`Size ${size}`} />
        <IButton variant="primary" size={size}>Save</IButton>
      </div>
    {/each}
  </section>
</div>
