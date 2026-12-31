{{--
  What it does: A data table with a column API - sorting, row selection, expandable and tree rows, fixed columns, pagination.
  How to use it: props columns, dataSource, rowKey, pagination, loading, size, scroll, rowSelection, rowSelectionName, emptyText, showHeader,
  expandedRowKeys, defaultExpandedRowKeys, defaultExpandAllRows, expandedRowRender, cells, sortParam, orderParam, caption, stack; slots empty (replaces the empty state).
  `@ispaCell('key')` writes the cells of a column.
  Footprint: fluid, height header and rows 39px small (8px padding), 47px middle (12px 8px), 55px large (16px); 32px selection column, 48px expand column; empty body 151px small (simple empty state, 32px margins).
  Vue twin: i-table. The server draws every state, so it works with no JavaScript; Alpine (`ispaTable`) adds select-all with its mixed state
  and the toggles of tree and expandable rows.

  Columns are arrays in the Vue shape: `title`, `dataIndex`, `key`, `align`, `width`, `fixed`, `ellipsis`, `className`, `sorter` (`true` only), `sortDirections`,
  `sortOrder`, `defaultSortOrder` and `children` (a header group). `row-key` is the field that identifies a record (default `key`, else the position).
  Sorting is a link: a sortable header links to this page with `?sort=key&order=ascend|descend` (`sort-param`, `order-param`; the other params stay and
  the page param is dropped). The data source is in the order the server gives it (the Vue `sorter: true`); the sorted column is read from the request.
  Pagination: `false` for none; left out, ten a page; an array like Vue (`pageSize`, `total`, `showSizeChanger`, `pageSizeOptions`, `showTotal`, `hideOnSinglePage`,
  `simple`, `size`, `position`, `disabled`, `showLessItems`, `current`, `param`, `sizeParam`). The page comes from the request (`?page=N`) and is cut from the data source
  when it holds every row; give `total` above the row count when the rows are already the page.
  `data-source` may also be a Laravel paginator: its items are the rows. A `LengthAwarePaginator` (`paginate()`) gives the total, the page size, the
  current page and the page name as well; a key in `pagination` wins over it, and `false` draws none. A `Paginator` or `CursorPaginator`
  (`simplePaginate()`, `cursorPaginate()`) has no total, so no page numbers are drawn: put `{{ $rows->links() }}` under the table.
  Selection: `row-selection` is `true` or an array (`type` checkbox|radio, `selectedRowKeys`, `hideSelectAll`, `columnWidth`, `fixed`). Each row is a native checkbox
  named `{row-selection-name}[]` (default `selected`; a radio posts `{row-selection-name}`) whose value is the row key, so a plain form posts the checked keys.
  Cell content (the Vue `bodyCell` slot): write `@ispaCell('column-key') ... @endIspaCell` inside the tag, with any Blade in it. It is drawn for every row with
  `$record`, `$value` (the field of the column) and `$index`, and sees the variables of the page; `{{ }}` escapes as everywhere. It wins over `cells`: an array
  of closures keyed by column key, `fn ($record, $index) => ...`, whose result is escaped unless it is a `Htmlable` (a `view('cells.actions', [...])`, an `HtmlString`).
  `expanded-row-render` is the same kind of closure for the expanded row. Tree rows: records with a `children` list render indented with a toggle; the server writes
  the expanded state (`default-expand-all-rows`, `expanded-row-keys`, `default-expanded-row-keys`) and hides the children of collapsed rows.
  Not supported: functions for `rowClassName`, `customRow`, `rowExpandable`, `rowKey` and `sorter`; `responsive` columns; the shadow of fixed columns while scrolling.
--}}
@props([
    'columns' => [],
    'dataSource' => [],
    'rowKey' => 'key',
    'pagination' => null,
    'loading' => false,
    'size' => 'large',
    'scroll' => null,
    'rowSelection' => null,
    'rowSelectionName' => 'selected',
    'emptyText' => '',
    'showHeader' => true,
    'expandedRowKeys' => null,
    'defaultExpandedRowKeys' => null,
    'defaultExpandAllRows' => false,
    'expandedRowRender' => null,
    'cells' => [],
    'sortParam' => 'sort',
    'orderParam' => 'order',
    'caption' => null,
    'stack' => null,
])
@php
    use Illuminate\Contracts\Pagination\CursorPaginator;
    use Illuminate\Contracts\Pagination\LengthAwarePaginator;
    use Illuminate\Contracts\Pagination\Paginator;
    use IspaTech\Element\Blade\Panels;
    use IspaTech\Element\Blade\Support;
    use IspaTech\Element\Blade\TableFit;
    use IspaTech\Element\Blade\Tables;

    $id = $attributes->get('id') ?: Support::id('table');
    $size = in_array($size, ['large', 'middle', 'small'], true) ? $size : 'large';
    $columns = array_values(array_filter((array) $columns, 'is_array'));
    $leaves = Tables::leaves($columns);
    $headerRows = Tables::headerRows($columns);
    $t = fn (string $key, array $replace = []) => __('ispa-element::element.'.$key, $replace);
    // Literal class names, so the Tailwind scanner finds them.
    $padding = ['large' => 'p-4', 'middle' => 'px-2 py-3', 'small' => 'p-2'][$size];
    $selectionPadding = ['large' => 'px-2', 'middle' => 'ps-0.5 pe-2', 'small' => 'ps-0.5 pe-2'][$size];
    $selectionY = ['large' => 'py-4', 'middle' => 'py-3', 'small' => 'py-2'][$size];
    $emptyScrollBox = ['large' => '-m-4 p-4', 'middle' => '-mx-2 -my-3 p-4', 'small' => '-m-2 p-4'][$size];
    $headerBg = 'bg-[color-mix(in_srgb,var(--color-ink)_2%,var(--color-surface))]';
    $sortedHeaderBg = 'bg-[color-mix(in_srgb,var(--color-ink)_6%,var(--color-surface))]';
    $line = 'border-[#f0f0f0] dark:border-border';
    $separator = 'before:absolute before:end-0 before:top-1/2 before:h-[1.6em] before:w-px before:-translate-y-1/2 before:bg-[#f0f0f0] dark:before:bg-border';
    $indentClasses = ['w-0', 'w-[15px]', 'w-[30px]', 'w-[45px]', 'w-[60px]', 'w-[75px]', 'w-[90px]', 'w-[105px]'];
    $align = ['left' => 'text-start', 'center' => 'text-center', 'right' => 'text-end'];
    $cls = fn (...$parts) => implode(' ', array_filter(array_merge(...array_map(fn ($part) => (array) $part, $parts))));

    // Sorting: the sorted column comes from the request, else from a column's `sortOrder` / `defaultSortOrder`.
    $sortKey = request()->query($sortParam);
    $sortOrder = request()->query($orderParam);
    $sortKey = is_string($sortKey) && in_array($sortOrder, ['ascend', 'descend'], true) ? $sortKey : null;
    if ($sortKey === null) {
        foreach ($leaves as $index => $column) {
            $given = $column['sortOrder'] ?? $column['defaultSortOrder'] ?? null;
            if (! empty($column['sorter']) && $given) {
                [$sortKey, $sortOrder] = [Tables::columnKey($column, $index), $given];
                break;
            }
        }
    }
    $orderOf = fn (array $column, int $index): ?string => $sortKey !== null && $sortKey === Tables::columnKey($column, $index) ? $sortOrder : null;
    // A paginator: its items are the rows, and what it knows stands where `pagination` says nothing.
    $paginator = $dataSource instanceof Paginator || $dataSource instanceof CursorPaginator ? $dataSource : null;
    if ($paginator) {
        $dataSource = $paginator->items();
        $given = (array) ($pagination ?: []);
        // Without a total there are no page numbers to draw.
        if ($pagination !== false && ($paginator instanceof LengthAwarePaginator || isset($given['total']))) {
            $pagination = $given + array_filter([
                'total' => $paginator instanceof LengthAwarePaginator ? $paginator->total() : null,
                'pageSize' => $paginator->perPage(),
                'current' => $paginator instanceof Paginator ? $paginator->currentPage() : null,
                'param' => method_exists($paginator, 'getPageName') ? $paginator->getPageName() : null,
            ], fn ($value) => $value !== null);
        } else {
            $pagination = false;
        }
    }
    $pagination = $pagination === false ? false : (array) ($pagination ?? []);
    $pageParam = $pagination === false ? 'page' : ($pagination['param'] ?? 'page');
    $sortLink = function (array $column, int $index) use ($orderOf, $sortParam, $orderParam, $pageParam) {
        $next = Tables::nextOrder($orderOf($column, $index), $column['sortDirections'] ?? ['ascend', 'descend']);
        $key = $next === null ? null : Tables::columnKey($column, $index);

        return [request()->url().Panels::query([$sortParam => $key, $orderParam => $next, $pageParam => null]), $next];
    };
    $sortTitle = fn (?string $order) => $order === 'ascend' ? $t('table.sort_desc') : ($order === 'descend' ? $t('table.cancel_sort') : $t('table.sort_asc'));

    // Records and pages.
    $records = collect($dataSource)->values()->all();
    $pagePart = false;
    if ($pagination !== false) {
        $perPage = (int) ($pagination['pageSize'] ?? 0);
        $asked = request()->integer($pagination['sizeParam'] ?? 'per_page', 0);
        // The size select writes the query: the size it offers wins over `pageSize`, which is then the first size.
        $offered = array_map('intval', (array) ($pagination['pageSizeOptions'] ?? [10, 20, 50, 100]));
        // A paginator has cut the rows already: the size in the query counts only when the server read it.
        if ($perPage <= 0 || (! $paginator && ! empty($pagination['showSizeChanger']) && in_array($asked, $offered, true))) {
            $perPage = $asked;
        }
        $perPage = $perPage > 0 ? $perPage : 10;
        $total = (int) ($pagination['total'] ?? 0);
        $total = $total > 0 ? $total : count($records);
        $last = max(1, (int) ceil($total / $perPage));
        $current = min(max(1, (int) ($pagination['current'] ?? request()->integer($pageParam, 1))), $last);
        $pagePart = ['current' => $current, 'pageSize' => $perPage, 'total' => $total];
        $records = Tables::page($records, $current, $perPage, $total);
    }
    // Where the page starts: without a key field the position over all pages is the key.
    $offset = $pagePart ? ($pagePart['current'] - 1) * $pagePart['pageSize'] : 0;
    $paginationShown = $pagePart && $pagePart['total'] > 0 && ! (($pagination['hideOnSinglePage'] ?? false) && $pagePart['total'] <= $pagePart['pageSize']);
    $paginationSize = $pagePart && isset($pagination['size']) ? ($pagination['size'] === 'small' ? 'xs' : 'base') : ($size === 'large' ? 'base' : 'xs');
    $position = (string) (($pagination['position'][0] ?? null) ?: 'bottomRight');
    $paginationAlign = str_ends_with($position, 'Left') ? 'justify-start' : (str_ends_with($position, 'Center') ? 'justify-center' : 'justify-end');

    // Expansion.
    // An array or a Collection (a loaded `children` relation).
    $childrenOf = fn ($record) => is_iterable($children = data_get($record, 'children')) ? collect($children)->values()->all() : [];
    $allKeys = function (array $records, ?string $parent = null) use (&$allKeys, $rowKey, $childrenOf): array {
        $out = [];
        foreach ($records as $index => $record) {
            $out[] = $key = Tables::rowKey($record, $index, $rowKey, $parent);
            array_push($out, ...$allKeys($childrenOf($record), $key));
        }

        return $out;
    };
    $expandedKeys = array_map('strval', $expandedRowKeys ?? $defaultExpandedRowKeys ?? ($defaultExpandAllRows ? $allKeys(collect($dataSource)->values()->all()) : []));
    $hasExpandColumn = is_callable($expandedRowRender);
    $isTree = collect($dataSource)->contains(fn ($record) => $childrenOf($record) !== []);

    /** The rows to draw: the page's records and every child (collapsed ones hidden). */
    $rows = [];
    $walk = function (array $records, int $level, ?string $parent, bool $visible) use (&$walk, &$rows, $rowKey, $childrenOf, $expandedKeys, $offset): void {
        foreach ($records as $index => $record) {
            $key = Tables::rowKey($record, $parent === null ? $offset + $index : $index, $rowKey, $parent);
            $children = $childrenOf($record);
            $rows[] = ['record' => $record, 'key' => $key, 'index' => $index, 'level' => $level, 'parent' => $parent, 'visible' => $visible, 'hasChildren' => $children !== []];
            $walk($children, $level + 1, $key, $visible && in_array($key, $expandedKeys, true));
        }
    };
    $walk($records, 0, null, true);

    // Selection.
    $selection = $rowSelection === null || $rowSelection === false ? null : (is_array($rowSelection) ? $rowSelection : []);
    $hasSelection = $selection !== null;
    $radio = ($selection['type'] ?? 'checkbox') === 'radio';
    $selectedKeys = array_map('strval', (array) ($selection['selectedRowKeys'] ?? []));
    $inputName = $radio ? $rowSelectionName : $rowSelectionName.'[]';
    $rowKeys = array_map(fn ($row) => $row['key'], $rows);
    $checkedCount = count(array_intersect($rowKeys, $selectedKeys));
    $allChecked = $rowKeys !== [] && $checkedCount === count($rowKeys);
    $someChecked = ! $allChecked && $checkedCount > 0;

    // Layout.
    $scrollX = is_array($scroll) ? ($scroll['x'] ?? null) : null;
    $scrollY = is_array($scroll) ? ($scroll['y'] ?? null) : null;
    $sideways = $scrollX !== null && $scrollX !== false;
    $anyFixed = collect($leaves)->contains(fn ($c) => Tables::fixedSide($c));
    $anyFixedLeft = collect($leaves)->contains(fn ($c) => Tables::fixedSide($c) === 'left');
    $fixedLayout = $scrollX !== 'max-content' && ($scrollY !== null || $anyFixed || collect($leaves)->contains(fn ($c) => ! empty($c['ellipsis'])));
    $tableStyle = [];
    if ($scrollX === true) {
        $tableStyle[] = 'width:auto;min-width:100%';
    } elseif ($sideways) {
        $tableStyle[] = 'width:'.($scrollX === 'max-content' ? 'max-content' : Tables::cssLength($scrollX)).';min-width:100%';
    }
    if ($fixedLayout) {
        $tableStyle[] = 'table-layout:fixed';
    }
    $selectionWidth = Tables::cssLength($selection['columnWidth'] ?? 32);
    $selectionSticky = $hasSelection && ($anyFixedLeft || ! empty($selection['fixed']));
    // Sticky offsets: the pixel width of the fixed cells before a fixed cell on its side.
    $offsets = [];
    $left = ($hasExpandColumn && $anyFixedLeft ? 48 : 0) + ($selectionSticky ? Tables::pixels($selectionWidth) : 0);
    foreach ($leaves as $i => $column) {
        if (Tables::fixedSide($column) === 'left') {
            $offsets[$i] = 'left:'.$left.'px';
            $left += Tables::pixels($column['width'] ?? null);
        }
    }
    $right = 0;
    for ($i = count($leaves) - 1; $i >= 0; $i--) {
        if (Tables::fixedSide($leaves[$i]) === 'right') {
            $offsets[$i] = 'right:'.$right.'px';
            $right += Tables::pixels($leaves[$i]['width'] ?? null);
        }
    }
    // The browser does not know what the fixed columns cover. With the scroll padding it brings a control that gets the focus out from behind them. A control
    // in a fixed column is in sight already: without the padding the table does not move for it. Alpine measures the widths.
    $anyFixedRight = collect($leaves)->contains(fn ($c) => Tables::fixedSide($c) === 'right');
    $scrollClass = array_filter([
        $sideways ? 'overflow-x-auto' : '',
        $anyFixedLeft || $selectionSticky ? 'not-has-[:is(th,td).sticky:focus-within]:scroll-pl-(--i-table-fixed-left)' : '',
        $anyFixedRight ? 'not-has-[:is(th,td).sticky:focus-within]:scroll-pr-(--i-table-fixed-right)' : '',
    ]);
    $scrollStyle = array_filter([
        $scrollY !== null ? 'max-height:'.Tables::cssLength($scrollY).';overflow-y:auto' : '',
        $left > 0 ? "--i-table-fixed-left:{$left}px" : '',
        $right > 0 ? "--i-table-fixed-right:{$right}px" : '',
    ]);
    $totalColumns = count($leaves) + ($hasSelection ? 1 : 0) + ($hasExpandColumn ? 1 : 0);

    // A table that fits its box. Only the display of the cells changes with its width, in CSS: every cell is there once, whatever the width.
    $stackAt = TableFit::stack($stack);
    $fitClasses = TableFit::classes();
    // A header group spans columns that would no longer stand side by side, so its columns do not fold.
    $foldAt = count($headerRows) > 1 ? null : TableFit::widest($leaves);
    $fits = $stackAt !== null || $foldAt !== null;
    $fit = fn (string $stacked, string $folded) => [$foldAt ? $fitClasses['FOLD'][$folded] : '', $stackAt ? $fitClasses['STACK'][$stacked] : ''];
    $fitColumn = function (array $column, string $part, string $folded) use ($fit, $foldAt, $fitClasses) {
        $fold = $foldAt && isset($fitClasses['FOLD_COLUMN'][$column['fold'] ?? '']) ? $column['fold'] : null;

        return [...$fit($part, $folded), $fold ? $fitClasses['FOLD_COLUMN'][$fold][$part] : ''];
    };
    $fitStart = fn (string $start) => [...$fit('cell-start', 'cell'), $stackAt ? $fitClasses['START'][$start] : ''];
    // The first column names the record, so it has no label unless it is given one.
    $labelOf = fn (array $column, int $index) => ! $fits || ($index === 0 && empty($column['label'])) ? null : TableFit::label($column);
    $fitClass = fn (...$parts) => $fits ? new \Illuminate\Support\HtmlString('class="'.$cls(...$parts).'"') : '';
    // What is no longer drawn as a table keeps its meaning only when the roles are written.
    $role = fn (string $name) => $fits ? new \Illuminate\Support\HtmlString('role="'.$name.'"') : '';
    $quietHead = ! collect($leaves)->contains(fn ($c) => ! empty($c['sorter'])) && ! ($hasSelection && ! $radio && empty($selection['hideSelectAll']));
    if ($fits) {
        $inset = $hasExpandColumn ? ($hasSelection ? 'both' : 'expand') : ($hasSelection ? 'choice' : 'none');
        array_push($scrollClass, ...array_filter([$fitClasses['BOX'], $fitClasses['PAD'][$size], $fitClasses['INSET'][$inset], $stackAt ? $fitClasses['BOX_STACK'][$stackAt] : '', $foldAt ? $fitClasses['BOX_FOLD'][$foldAt] : '', 'overflow-x-auto']));
        $scrollClass = array_unique($scrollClass);
    }
    if ($foldAt) {
        $tableStyle[] = TableFit::tracks($leaves, [...($hasExpandColumn ? ['48px'] : []), ...($hasSelection ? [$selectionWidth] : [])]);
    }
    $skeletonRows = max(1, min(10, $pagePart ? $pagePart['pageSize'] : 10));
    $spinning = (bool) $loading;

    // A cell's content: its `@ispaCell`, else the closure of its column, else the field; closures return text (escaped) or Htmlable (as is).
    $cellSlots = $__laravel_slots ?? [];
    $cellHtml = function (array $column, int $index, $record, int $position) use ($cells, $cellSlots): string {
        $key = Tables::columnKey($column, $index);
        $value = data_get($record, is_array($path = $column['dataIndex'] ?? null) ? implode('.', $path) : (string) $path);
        if (($cellSlots['cell:'.$key] ?? null) instanceof \Closure) {
            ob_start();
            try {
                $cellSlots['cell:'.$key]($record, $value, $position);
            } finally {
                $html = (string) ob_get_clean();
            }

            return trim($html);
        }
        if (isset($cells[$key]) && is_callable($cells[$key])) {
            $out = $cells[$key]($record, $position);

            return $out instanceof \Illuminate\Contracts\Support\Htmlable ? $out->toHtml() : e((string) $out);
        }

        return e(Tables::text($value));
    };
    $titleHtml = fn ($column) => ($column['title'] ?? null) instanceof \Illuminate\Contracts\Support\Htmlable ? $column['title']->toHtml() : e((string) ($column['title'] ?? ''));
    $columnClass = fn (array $column) => array_filter([$column['className'] ?? null, $column['class'] ?? null]);
    $fixedClass = fn (array $column) => Tables::fixedSide($column) ? 'sticky z-[2]' : '';
    $expandButton = 'relative inline-flex size-[17px] scale-[0.94] items-center justify-center rounded-sm border border-[#f0f0f0] bg-surface text-ink/88 hover:border-current focus-visible:border-current dark:border-border';
    $expandCounter = 0;
@endphp
<div {{ $attributes->class('i-table clear-both max-w-full')->merge(['id' => $id, 'data-size' => $size, 'x-data' => 'ispaTable', 'aria-busy' => $spinning ? 'true' : null]) }}>
    <x-ispa::spin :spinning="$spinning" class="expressive:[&>[data-part=overlay]]:hidden expressive:[&>[data-part=content]]:opacity-100">
        <div class="relative rounded-t-[10px] bg-surface text-sm/[1.5714285714285714] text-ink/88" data-part="container">
            <div class="{{ implode(' ', $scrollClass) }}" @if ($scrollStyle) style="{{ implode(';', $scrollStyle) }}" @endif data-part="scroll">
                <table class="{{ $cls('w-full border-separate border-spacing-0 text-start', $fit('table', 'table')) }}" {{ $role('table') }} @if ($tableStyle) style="{{ implode(';', $tableStyle) }}" @endif>
                    @if (filled($caption))<caption class="sr-only">{{ $caption }}</caption>@endif
                    <colgroup {{ $fitClass($fit('columns', 'columns')) }}>
                        @if ($hasExpandColumn)<col style="width:48px">@endif
                        @if ($hasSelection)<col style="width:{{ $selectionWidth }}">@endif
                        @foreach ($leaves as $column)
                            <col @if (Tables::cssLength($column['width'] ?? null)) style="width:{{ Tables::cssLength($column['width']) }}" @endif>
                        @endforeach
                    </colgroup>
                    @if ($showHeader)
                        <thead class="{{ $cls($scrollY !== null ? 'sticky top-0 z-[3]' : '', $fit($quietHead ? 'thead-quiet' : 'thead', 'part')) }}" {{ $role('rowgroup') }} data-part="thead">
                            @foreach ($headerRows as $r => $headerCells)
                                <tr {{ $fitClass($fit('head-row', 'part')) }} {{ $role('row') }}>
                                    @if ($hasExpandColumn && $r === 0)
                                        <th @if (count($headerRows) > 1) rowspan="{{ count($headerRows) }}" @endif class="{{ $cls($headerBg, $line, $padding, 'border-b first:rounded-ss-[10px]', $anyFixedLeft ? 'sticky z-[2]' : '', $fit('head', 'head')) }}" {{ $role('columnheader') }} @if ($anyFixedLeft) style="left:0px" data-fixed="left" @endif data-part="expand-th"></th>
                                    @endif
                                    @if ($hasSelection && $r === 0)
                                        <th scope="col" @if (count($headerRows) > 1) rowspan="{{ count($headerRows) }}" @endif class="{{ $cls($headerBg, $line, $selectionPadding, $selectionY, 'border-b text-center first:rounded-ss-[10px]', $selectionSticky ? 'sticky z-[3]' : '', $fit('head-choice', 'head'), $stackAt ? 'table-stacked:w-8' : '') }}" {{ $role('columnheader') }} @if ($selectionSticky) style="left:{{ $hasExpandColumn ? 48 : 0 }}px" data-fixed="left" @endif data-part="selection">
                                            @if (! $radio && empty($selection['hideSelectAll']))
                                                <x-ispa::checkbox :model-value="$allChecked" :disabled="$rowKeys === []" :aria-checked="$someChecked ? 'mixed' : null" :aria-label="$t('table.select_all')" aria-controls="{{ $id }}" data-part="select-all" />
                                            @endif
                                        </th>
                                    @endif
                                    @foreach ($headerCells as $c => $cell)
                                        @php
                                            $column = $cell['column'];
                                            $first = $r === 0 ? 'first:rounded-ss-[10px] last:rounded-se-[10px]' : '';
                                            $divider = $c < count($headerCells) - 1;
                                        @endphp
                                        @if ($cell['leaf'] < 0)
                                            <th scope="colgroup" colspan="{{ $cell['colSpan'] }}" class="{{ $cls($headerBg, $line, $padding, isset($column['align']) ? $align[$column['align']] ?? 'text-start' : 'text-center', $columnClass($column), 'relative border-b font-semibold break-words text-ink/88', $first, $divider ? $separator : '', $fit('head', 'head')) }}" {{ $role('columnheader') }} data-part="th-group">{!! $titleHtml($column) !!}</th>
                                        @else
                                            @php
                                                $order = $orderOf($column, $cell['leaf']);
                                                $sortable = ! empty($column['sorter']);
                                                [$href] = $sortable ? $sortLink($column, $cell['leaf']) : [null];
                                                $ariaSort = $order === 'ascend' ? 'ascending' : ($order === 'descend' ? 'descending' : null);
                                            @endphp
                                            <th scope="col" @if ($cell['rowSpan'] > 1) rowspan="{{ $cell['rowSpan'] }}" @endif
                                                class="{{ $cls($order ? $sortedHeaderBg : $headerBg, $line, $padding, $align[$column['align'] ?? ''] ?? 'text-start', $columnClass($column), $fixedClass($column), 'relative border-b font-semibold break-words text-ink/88', $first, $divider && ! $order ? $separator : '', $sortable ? 'cursor-pointer hover:bg-[color-mix(in_srgb,var(--color-ink)_6%,var(--color-surface))] hover:before:bg-transparent' : '', ! empty($column['ellipsis']) ? 'truncate' : '', $fitColumn($column, $sortable ? 'head-sort' : 'head', 'head')) }}"
                                                @if (isset($offsets[$cell['leaf']])) style="{{ $offsets[$cell['leaf']] }}" @endif
                                                @if (Tables::fixedSide($column)) data-fixed="{{ Tables::fixedSide($column) }}" @endif
                                                @if ($sortable && $ariaSort) aria-sort="{{ $ariaSort }}" @endif
                                                {{ $role('columnheader') }}
                                                data-part="th">
                                                @if ($sortable)
                                                    {{-- A stretched link: the whole header is the target, and the other query params stay. --}}
                                                    <a href="{{ $href }}" title="{{ $sortTitle($order) }}" aria-label="{{ $t('table.sort', ['column' => html_entity_decode(strip_tags($titleHtml($column)), ENT_QUOTES)]) }}" class="flex flex-auto items-center justify-between text-inherit no-underline after:absolute after:inset-0 after:content-[''] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus" data-part="sorters">
                                                        <span class="min-w-0 flex-1">{!! $titleHtml($column) !!}</span>
                                                        <span class="ms-1 inline-flex flex-col items-center text-ink/30" aria-hidden="true" data-part="sorter">
                                                            <svg viewBox="0 0 1024 1024" class="size-3 {{ $order === 'ascend' ? 'text-primary-mark expressive:animate-caret-turn' : '' }}" fill="currentColor"><path d="M858.9 689L530.5 308.2c-9.4-10.9-27.5-10.9-37 0L165.1 689c-12.2 14.2-1.2 35 18.5 35h656.8c19.7 0 30.7-20.8 18.5-35z" /></svg>
                                                            <svg viewBox="0 0 1024 1024" class="-mt-[0.3em] size-3 {{ $order === 'descend' ? 'text-primary-mark expressive:animate-caret-turn' : '' }}" fill="currentColor"><path d="M840.4 300H183.6c-19.7 0-30.7 20.8-18.5 35l328.4 380.8c9.4 10.9 27.5 10.9 37 0L858.9 335c12.2-14.2 1.2-35-18.5-35z" /></svg>
                                                        </span>
                                                    </a>
                                                @else
                                                    {!! $titleHtml($column) !!}
                                                @endif
                                            </th>
                                        @endif
                                    @endforeach
                                </tr>
                            @endforeach
                        </thead>
                    @endif
                    <tbody {{ $fitClass($fit('tbody', 'part')) }} {{ $role('rowgroup') }} data-part="tbody">
                        @if ($spinning)
                            @for ($n = 1; $n <= $skeletonRows; $n++)
                                <tr class="hidden expressive:table-row" aria-hidden="true" data-part="skeleton-row">
                                    @for ($c = 0; $c < $totalColumns; $c++)
                                        <td class="{{ $cls($line, $padding, 'border-b') }}"><x-ispa::skeleton :lines="1" /></td>
                                    @endfor
                                </tr>
                            @endfor
                        @endif
                        @foreach ($rows as $row)
                            @php
                                $record = $row['record'];
                                $key = $row['key'];
                                $isOpen = in_array($key, $expandedKeys, true);
                                $isChecked = in_array($key, $selectedKeys, true);
                                $panelId = $hasExpandColumn && $row['level'] === 0 ? $id.'-expanded-'.(++$expandCounter) : null;
                            @endphp
                            <tr
                                {{ $role('row') }}
                                class="{{ $cls($fit('row', 'row'), $fits ? 'table-folded:[&[hidden]]:hidden table-stacked:[&[hidden]]:hidden' : '', 'group/row expressive:[&>td]:transition-colors expressive:[&>td]:duration-100 hover:[&>td]:bg-[color-mix(in_srgb,var(--color-ink)_2%,var(--color-surface))] has-[[data-part=row-select]:checked]:[&>td]:bg-primary-soft has-[[data-part=row-select]:checked]:hover:[&>td]:bg-[color-mix(in_srgb,var(--color-primary)_14%,var(--color-surface))] expressive:has-[[data-part=row-select]:checked]:[&>td]:duration-fast', $spinning ? 'expressive:hidden' : '') }}"
                                @if (! $row['visible']) hidden @endif
                                data-row-key="{{ $key }}" data-level="{{ $row['level'] }}" @if ($row['parent'] !== null) data-parent="{{ $row['parent'] }}" @endif
                                @if ($hasSelection) aria-selected="{{ $isChecked ? 'true' : 'false' }}" @endif
                                data-part="row">
                                @if ($hasExpandColumn)
                                    <td class="{{ $cls($line, $padding, 'border-b bg-surface text-center', $anyFixedLeft ? 'sticky z-[2]' : '', $fitStart('expand')) }}" {{ $role('cell') }} @if ($anyFixedLeft) style="left:0px" @endif>
                                        @if ($row['level'] === 0)
                                            <button type="button" class="{{ $expandButton }} align-[-3px]" aria-expanded="{{ $isOpen ? 'true' : 'false' }}" aria-controls="{{ $panelId }}" aria-label="{{ $isOpen ? $t('table.collapse') : $t('table.expand') }}" data-part="expand">
                                                <span class="absolute inset-x-[3px] top-[7px] h-px bg-current"></span>
                                                <span class="absolute inset-y-[3px] start-[7px] w-px bg-current {{ $isOpen ? 'hidden' : '' }}" data-part="plus"></span>
                                            </button>
                                        @endif
                                    </td>
                                @endif
                                @if ($hasSelection)
                                    <td class="{{ $cls($line, $selectionPadding, $selectionY, 'border-b bg-surface text-center', $selectionSticky ? 'sticky z-[2]' : '', $fitStart($hasExpandColumn ? 'after' : 'choice')) }}" {{ $role('cell') }} @if ($selectionSticky) style="left:{{ $hasExpandColumn ? 48 : 0 }}px" @endif data-part="selection-cell">
                                        @if ($radio)
                                            <x-ispa::radio :name="$inputName" :value="$key" :checked="$isChecked" :aria-label="$t('table.select_row')" data-part="row-select" />
                                        @else
                                            <x-ispa::checkbox :name="$inputName" :value="$key" :model-value="$isChecked" :aria-label="$t('table.select_row')" data-part="row-select" />
                                        @endif
                                    </td>
                                @endif
                                @foreach ($leaves as $i => $column)
                                    @php($order = $orderOf($column, $i))
                                    @php($label = $labelOf($column, $i))
                                    @php($html = $cellHtml($column, $i, $record, $row['index']))
                                    <td class="{{ $cls($line, $padding, $align[$column['align'] ?? ''] ?? 'text-start', $columnClass($column), $fixedClass($column), 'border-b break-words transition-colors duration-fast motion-reduce:transition-none', Tables::fixedSide($column) ? 'bg-surface' : ($order ? $headerBg : ''), ! empty($column['ellipsis']) ? 'truncate' : '', $fitColumn($column, $label === null ? 'cell' : 'cell-label', 'cell')) }}" {{ $role('cell') }} @if ($label !== null) data-label="{{ $label }}" @endif @if (isset($offsets[$i])) style="{{ $offsets[$i] }}" @endif data-part="td">{{-- Nothing around the content, so that an empty cell is `:empty`.
                                        --}}@if ($i === 0 && $isTree)
                                            {{-- The indent and the button float and the button, so block content sits beside them. --}}
                                            <span class="float-start h-px {{ $indentClasses[min($row['level'], count($indentClasses) - 1)] }}" data-part="indent"></span>
                                            @if ($row['hasChildren'])
                                                <button type="button" class="{{ $expandButton }} float-start me-2 mt-[2.5px] flex" aria-expanded="{{ $isOpen ? 'true' : 'false' }}" aria-label="{{ $isOpen ? $t('table.collapse') : $t('table.expand') }}" data-part="tree-expand">
                                                    <span class="absolute inset-x-[3px] top-[7px] h-px bg-current"></span>
                                                    <span class="absolute inset-y-[3px] start-[7px] w-px bg-current {{ $isOpen ? 'hidden' : '' }}" data-part="plus"></span>
                                                </button>
                                            @else
                                                <span class="float-start me-2 mt-[2.5px] h-[17px] w-[17px]"></span>
                                            @endif
                                        @endif{!! $html !!}</td>
                                @endforeach
                            </tr>
                            @if ($panelId)
                                <tr id="{{ $panelId }}" @if (! $isOpen) hidden @endif data-for="{{ $key }}" {{ $fitClass($fit('row', 'row'), 'table-folded:[&[hidden]]:hidden table-stacked:[&[hidden]]:hidden') }} {{ $role('row') }} data-part="expanded-row">
                                    <td colspan="{{ $totalColumns }}" class="{{ $cls($line, $padding, 'border-b', $headerBg, $fit('cell-full', 'cell-full')) }}" {{ $role('cell') }}>{!! ($out = $expandedRowRender($record, $row['index'])) instanceof \Illuminate\Contracts\Support\Htmlable ? $out->toHtml() : e((string) $out) !!}</td>
                                </tr>
                            @endif
                        @endforeach
                        @if ($rows === [])
                            <tr data-part="empty-row" class="{{ $cls($fit('row', 'row'), $spinning ? 'expressive:hidden' : '') }}" {{ $role('row') }}>
                                <td colspan="{{ $totalColumns }}" class="{{ $cls($line, $padding, 'border-b text-center text-ink-faint', $fit('cell-full', 'cell-full')) }}" {{ $role('cell') }} data-part="empty">
                                    {{-- The sideways-scroll placeholder box: the cell padding taken back, 16px of its own. --}}
                                    <div class="{{ $sideways ? $emptyScrollBox : '' }}">
                                        @isset($empty)
                                            {{ $empty }}
                                        @elseif (filled($emptyText))
                                            {{ $emptyText }}
                                        @else
                                            <x-ispa::empty simple class="my-8" />
                                        @endisset
                                    </div>
                                </td>
                            </tr>
                        @endif
                    </tbody>
                </table>
            </div>
        </div>
    </x-ispa::spin>
    @if ($paginationShown)
        <x-ispa::pagination
            :class="'mt-4 flex '.$paginationAlign"
            :model-value="$pagePart['current']"
            :page-size="$pagePart['pageSize']"
            :total="$pagePart['total']"
            :size="$paginationSize"
            :param="$pageParam"
            :size-param="$pagination['sizeParam'] ?? 'per_page'"
            :show-size-changer="$pagination['showSizeChanger'] ?? null"
            :page-size-options="$pagination['pageSizeOptions'] ?? ['10', '20', '50', '100']"
            :keep-on-resize="$pagination['keepOnResize'] ?? null"
            :show-total="$pagination['showTotal'] ?? null"
            :show-less-items="(bool) ($pagination['showLessItems'] ?? false)"
            :simple="(bool) ($pagination['simple'] ?? false)"
            :disabled="(bool) ($pagination['disabled'] ?? false)"
        />
    @endif
</div>
