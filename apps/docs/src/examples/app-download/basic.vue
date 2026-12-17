<template>
  <div class="max-w-2xl space-y-8 p-6">
    <i-app-download
      data-testid="full"
      ios="https://apps.apple.com/app/id0000000000"
      android="https://play.google.com/store/apps/details?id=vn.example.app"
      app-name="Sổ Tay Công Giáo"
      qr="https://example.com/app"
    />
    <i-app-download data-testid="android-only" android="https://play.google.com/store/apps/details?id=vn.example.app" size="sm" />
    <i-app-download data-testid="badge" ios="https://apps.apple.com/app/id0000000000" size="lg">
      <template #ios><span class="rounded-md bg-ink px-4 py-2 text-sm text-surface">Badge from the site</span></template>
    </i-app-download>
  </div>
</template>
