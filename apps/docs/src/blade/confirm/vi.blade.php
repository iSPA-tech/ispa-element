{{-- lang: vi --}}
<div class="space-y-4 p-6" x-data="{ log: 'Chưa có' }">
    <p class="max-w-prose text-sm text-ink-muted">
        Hộp xác nhận lấy nút «Đồng ý» và «Hủy» từ chuỗi của trang, do thẻ <code>&lt;x-ispa::strings /&gt;</code> ghi ra.
    </p>
    <x-ispa::button variant="danger" x-on:click="$ispaConfirm({ title: 'Xóa bài viết này?' }).then((ok) => log = ok ? 'Đã xóa' : 'Đã giữ lại')">Xóa bài viết</x-ispa::button>
    <p class="text-sm text-ink-muted" data-testid="log" x-text="`Kết quả: ${log}`">Kết quả: Chưa có</p>
</div>
