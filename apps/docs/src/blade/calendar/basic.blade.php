@php
    // "Today" is pinned so the screenshots are the same every day.
    $events = [
        ['title' => 'Họp ban điều hành', 'start' => '2026-11-30T09:00'],
        ['title' => 'Thánh lễ Chúa nhật', 'start' => '2026-12-06T07:00', 'href' => '/mass'],
        ['title' => 'Thánh lễ Chúa nhật', 'start' => '2026-12-13T07:00', 'href' => '/mass'],
        ['title' => 'Họp mục vụ', 'start' => '2026-12-18T19:30'],
        ['title' => 'Tiệc Giáng Sinh', 'start' => '2026-12-24'],
        ['title' => 'Ca đoàn tập hát', 'start' => '2026-12-24T18:00'],
        ['title' => 'Hoạt cảnh Giáng Sinh', 'start' => '2026-12-24T19:00'],
        ['title' => 'Hang đá mở cửa', 'start' => '2026-12-24T17:00'],
        ['title' => 'Thánh lễ đêm', 'start' => '2026-12-24T23:30', 'href' => '/mass'],
        ['title' => 'Tĩnh tâm giáo xứ', 'start' => '2026-12-28', 'end' => '2026-12-30', 'color' => '#81300e'],
        ['title' => 'Lễ ra mắt ban mới', 'start' => '2027-01-02T10:00'],
    ];
@endphp
<div class="max-w-4xl space-y-8 p-6">
    <x-ispa::calendar month="2026-12" today="2026-12-18" selectable :events="$events">
        <x-slot:header-extra><x-ispa::button size="sm">New event</x-ispa::button></x-slot:header-extra>
    </x-ispa::calendar>
    {{-- A month of four weeks has the same height: February 2027 starts on a Monday. --}}
    <x-ispa::calendar month="2027-02" today="2026-12-18" />
</div>
