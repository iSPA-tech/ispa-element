<div class="max-w-2xl space-y-8 p-6">
    <x-ispa::app-download data-testid="full" ios="https://apps.apple.com/app/id0000000000" android="https://play.google.com/store/apps/details?id=vn.example.app" app-name="Sổ Tay Công Giáo" qr="https://example.com/app" />
    <x-ispa::app-download data-testid="android-only" android="https://play.google.com/store/apps/details?id=vn.example.app" size="sm" />
    <x-ispa::app-download data-testid="badge" ios="https://apps.apple.com/app/id0000000000" size="lg">
        <x-slot:ios-badge><span class="rounded-md bg-ink px-4 py-2 text-sm text-surface">Badge from the site</span></x-slot:ios-badge>
    </x-ispa::app-download>
</div>
