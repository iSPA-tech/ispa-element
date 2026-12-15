<template>
  <div class="grid max-w-sm gap-2 p-6">
    <label for="pw" class="text-sm font-medium text-ink">Password</label>
    <input id="pw" type="password" autocomplete="new-password" aria-describedby="pw-hint" class="h-10 w-full rounded-lg bg-surface px-3 text-sm text-ink inset-ring inset-ring-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus" />
    <i-password-strength for="pw" id="pw-hint" />
  </div>
</template>
