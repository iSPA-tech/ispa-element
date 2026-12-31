{{-- The same table as table-fit.vue: the test sets the width of the box. --}}
@php
    $loans = [
        ['id' => 1, 'book' => 'Dế Mèn phiêu lưu ký', 'reader' => 'Nguyễn Thị Phương Thảo', 'category' => 'Văn học thiếu nhi Việt Nam thế kỷ hai mươi', 'due' => '2027-01-05', 'copies' => 3, 'note' => ''],
        ['id' => 2, 'book' => 'El ingenioso hidalgo don Quijote de la Mancha', 'reader' => 'María Fernanda Rodríguez-Santamaría', 'category' => 'Literatura', 'due' => '2027-01-12', 'copies' => 1, 'note' => 'Pendiente de devolución'],
        ['id' => 3, 'book' => 'averyveryverylongtitlewithoutanyspacethatcannotbreakanywhereatall', 'reader' => 'Li', 'category' => 'Test', 'due' => '2027-02-01', 'copies' => 12, 'note' => ''],
    ];
@endphp
<button type="button">Before</button>
<form id="form" onsubmit="return false">
    <div id="box">
        <x-ispa::table row-key="id" caption="Loans" size="small" stack :data-source="$loans" :row-selection="[]" :pagination="['pageSize' => 2]" :columns="[
            ['title' => 'Book', 'key' => 'book', 'dataIndex' => 'book', 'sorter' => true],
            ['title' => 'Reader', 'key' => 'reader', 'dataIndex' => 'reader'],
            ['title' => 'Category', 'key' => 'category', 'dataIndex' => 'category', 'fold' => 'lg'],
            ['title' => 'Fecha de devolución prevista', 'key' => 'due', 'dataIndex' => 'due', 'width' => 130, 'sorter' => true],
            ['title' => 'Copies', 'key' => 'copies', 'align' => 'right', 'width' => 90],
            ['title' => 'Note', 'key' => 'note', 'dataIndex' => 'note', 'fold' => 'md'],
            ['title' => 'Actions', 'key' => 'actions', 'align' => 'right', 'label' => false],
        ]">
            @ispaCell('book')<a href="#book">{{ $record['book'] }}</a>@endIspaCell
            @ispaCell('copies')<input name="copies-{{ $record['id'] }}" value="{{ $record['copies'] }}" aria-label="Copies {{ $record['id'] }}" size="3" class="rounded border border-border-strong px-1">@endIspaCell
            @ispaCell('actions')
                <span class="inline-flex gap-1">
                    <x-ispa::button size="sm" onclick="document.getElementById('clicked').textContent = 'renew {{ $record['id'] }}'">Renew {{ $record['id'] }}</x-ispa::button>
                    <x-ispa::button size="sm" variant="text">Return {{ $record['id'] }}</x-ispa::button>
                </span>
            @endIspaCell
        </x-ispa::table>
    </div>
</form>
<button type="button">After</button>
<output id="clicked"></output>
