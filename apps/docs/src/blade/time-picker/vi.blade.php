{{-- lang: vi --}}
<div class="max-w-xl space-y-4 p-6" x-data="{ gio: null }">
    <h2 id="tp-vi" class="text-sm font-semibold">Giờ mở cửa, theo giờ 24</h2>
    <x-ispa::time-picker name="gio" format="HH:mm" value-format="HH:mm" x-model="gio" aria-label="Giờ mở cửa" data-testid="gio" />
    <p class="text-sm text-ink-muted" data-testid="gio-value" x-text="'Giờ mở cửa: ' + (gio || 'chưa chọn')">Giờ mở cửa: chưa chọn</p>
</div>
