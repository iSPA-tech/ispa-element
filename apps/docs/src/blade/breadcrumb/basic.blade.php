@php
    $trail = [
        ['label' => 'Home', 'href' => '/'],
        ['label' => 'Đào tạo', 'href' => '/dao-tao'],
        ['label' => 'Khóa học nền tảng', 'href' => '/dao-tao/nen-tang'],
        ['label' => 'Bài 1: A long lesson title that must be cut with an ellipsis instead of pushing the page sideways'],
    ];
@endphp
<div class="grid max-w-3xl gap-6 p-6">
    <x-ispa::breadcrumb :items="$trail" />
    <x-ispa::breadcrumb :items="$trail" separator="slash" />
    <x-ispa::breadcrumb :items="$trail" json-ld base-url="https://example.com" label="Đường dẫn trang" />
</div>
