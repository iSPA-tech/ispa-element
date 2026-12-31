{{--
  What it does: Expandable list of nested nodes, with selection, optional checkboxes, connecting lines and children that load when a node opens.
  How to use it: props treeData, fieldNames, blockNode, showLine, defaultExpandAll, defaultExpandedKeys, expandedKeys,
  selectedKeys, checkedKeys, checkable, name, loadUrl, parentKeys; slot empty (shown while there are no nodes; the text "No data" without it). `treeData` is a list of
  ['key' => ..., 'title' => ..., 'children' => [...], 'isLeaf' => ..., 'disabled' => ...] (`fieldNames` renames them).
  The server writes the final state: open nodes, `aria-selected`, `aria-checked` (`mixed` for a parent with some children
  checked) and, with `name`, one hidden `name[]` input per node that posts when the node is checked, and one
  per checked key whose node comes later with `load-url`. Alpine (`ispaTree`)
  adds opening and closing, the WAI-ARIA treeview keys, checking (the hidden inputs follow) and the children that load
  from `load-url` (GET `?key=<node key>`, a JSON list of child nodes).
  `parentKeys` names the parent of each checked key that loads later (`$rights->pluck('parent_id', 'id')`): with it the parent shows as half checked and
  unchecking it takes the key away. `data-unplaced` on the tree counts the checked keys whose parent is not known; these stay whatever is unchecked.
  Footprint: fluid, height rows of 24px, 32px with block nodes.
  Vue twin: i-tree. The Vue `loadData` function and `title` slot cannot cross from Blade: `load-url` and the node's
  `title` string replace them.
--}}
@props([
    'treeData' => [],
    'fieldNames' => [],
    'blockNode' => false,
    'showLine' => false,
    'defaultExpandAll' => false,
    'defaultExpandedKeys' => [],
    'expandedKeys' => null,
    'selectedKeys' => null,
    'checkedKeys' => null,
    'checkable' => false,
    'name' => null,
    'loadUrl' => null,
    'parentKeys' => null,
    'empty' => null,
])
@php
    $names = $fieldNames + ['key' => 'key', 'title' => 'title', 'children' => 'children'];
    $id = $attributes->get('id') ?: \IspaTech\Element\Blade\Support::id('tree');
    $postName = filled($name) ? (str_ends_with((string) $name, '[]') ? $name : $name.'[]') : null;

    // The data as nodes: string keys, the children nested, and what a node can do.
    $build = function (iterable $list) use (&$build, $names, $loadUrl): array {
        $out = [];
        foreach ($list as $raw) {
            $kids = data_get($raw, $names['children']);
            $node = [
                'key' => (string) data_get($raw, $names['key']),
                'title' => (string) data_get($raw, $names['title'], ''),
                'disabled' => data_get($raw, 'disabled') === true,
                'isLeaf' => data_get($raw, 'isLeaf') === true,
                'children' => [],
                'canExpand' => false,
            ];
            $node['children'] = is_iterable($kids) ? $build($kids) : [];
            $node['canExpand'] = $node['children'] !== [] || (! $node['isLeaf'] && (filled($loadUrl) || data_get($raw, 'isLeaf') === false));
            $out[] = $node;
        }

        return $out;
    };
    $nodes = $build(is_iterable($treeData) ? $treeData : []);

    $withKids = function (array $list) use (&$withKids): array {
        $keys = [];
        foreach ($list as $node) {
            if ($node['children'] !== []) {
                $keys = [...$keys, $node['key'], ...$withKids($node['children'])];
            }
        }

        return $keys;
    };
    $expanded = array_map('strval', $expandedKeys ?? ($defaultExpandAll ? $withKids($nodes) : (array) $defaultExpandedKeys));
    $selected = array_map('strval', (array) ($selectedKeys ?? []));

    // The checked and half checked keys: a parent key stands for everything under it, a parent is checked when all its children are.
    $given = array_map('strval', (array) ($checkedKeys ?? []));
    $checked = [];
    $half = [];
    $mark = function (array $list, bool $inherited) use (&$mark, &$checked, $given): void {
        foreach ($list as $node) {
            $on = $inherited || in_array($node['key'], $given, true);
            if ($on) {
                $checked[$node['key']] = true;
            }
            $mark($node['children'], $on);
        }
    };
    $mark($nodes, false);
    // Checked keys whose nodes load later: `under` names the nearest node above each, as far as `parentKeys` says, and `chains` is what Alpine needs of it.
    $known = [];
    $index = function (array $list) use (&$index, &$known): void {
        foreach ($list as $node) {
            $known[$node['key']] = true;
            $index($node['children']);
        }
    };
    $index($nodes);
    $parents = collect($parentKeys ?? [])->filter(fn ($parent) => filled($parent))->map(fn ($parent) => (string) $parent)->all();
    $later = $checkable && filled($loadUrl) ? array_values(array_unique(array_filter($given, fn ($key) => ! isset($known[$key])))) : [];
    $under = [];
    $chains = [];
    foreach ($later as $key) {
        $at = $key;
        $seen = [];
        while (isset($parents[$at]) && ! isset($seen[$at])) {
            $seen[$at] = true;
            $chains[$at] = $parents[$at];
            $at = $parents[$at];
            if (isset($known[$at])) {
                $under[$key] = $at;
                $half[$at] = true;
                break;
            }
        }
    }
    $settle = function (array $node) use (&$settle, &$checked, &$half): void {
        if ($node['children'] === []) {
            return;
        }
        foreach ($node['children'] as $child) {
            $settle($child);
        }
        $all = true;
        $some = false;
        foreach ($node['children'] as $child) {
            $on = isset($checked[$child['key']]);
            $all = $all && $on;
            $some = $some || $on || isset($half[$child['key']]);
        }
        if ($all) {
            $checked[$node['key']] = true;
        } elseif ($some) {
            $half[$node['key']] = true;
        }
    };
    foreach ($nodes as $node) {
        $settle($node);
    }

    // A flat list in tree order; the markup below nests it again with the `close` counts.
    $rows = [];
    $stack = 0;
    $tabKey = null;
    $firstKey = null;
    $flatten = function (array $list, int $level, bool $shown) use (&$flatten, &$rows, &$stack, &$tabKey, &$firstKey, $expanded, $selected, $checked, $half): void {
        foreach ($list as $i => $node) {
            $open = $node['canExpand'] && in_array($node['key'], $expanded, true);
            if ($shown) {
                $firstKey ??= $node['key'];
                if ($tabKey === null && in_array($node['key'], $selected, true)) {
                    $tabKey = $node['key'];
                }
            }
            $rows[] = $node + [
                'level' => $level,
                'pos' => $i + 1,
                'size' => count($list),
                'open' => $open,
                'state' => isset($checked[$node['key']]) ? 'true' : (isset($half[$node['key']]) ? 'mixed' : 'false'),
                'selected' => in_array($node['key'], $selected, true),
                'tpl' => false,
            ];
            $flatten($node['children'], $level + 1, $shown && $open);
        }
    };
    $flatten($nodes, 0, true);
    $tabKey ??= $firstKey;

    // How many open groups each row closes first, from the levels alone.
    $open = [];
    foreach ($rows as $n => $row) {
        $closes = 0;
        while ($open !== [] && end($open) >= $row['level']) {
            array_pop($open);
            $closes++;
        }
        $rows[$n]['close'] = $closes;
        if ($row['canExpand']) {
            $open[] = $row['level'];
        }
    }
    $trailing = count($open);

    // The node Alpine copies for the children it loads: one parent row, level 2, with the placeholders `__key__` and `__title__`.
    $template = [
        'key' => '__key__', 'title' => '__title__', 'disabled' => false, 'isLeaf' => false, 'children' => [], 'canExpand' => true,
        'level' => 1, 'pos' => 1, 'size' => 1, 'open' => false, 'state' => 'false', 'selected' => false, 'tpl' => true, 'close' => $trailing,
    ];
    if (filled($loadUrl)) {
        $rows[] = $template;
        $trailing = 0;
    }

    // `loadUrl` is last and always there (empty when unused), so the JSON never ends in two closing braces in a row.
    $config = \IspaTech\Element\Blade\Js::from([
        'fieldNames' => $names,
        ...($chains === [] ? [] : ['parentKeys' => (object) $chains]),
        'loadUrl' => filled($loadUrl) ? (string) $loadUrl : '',
    ]);
    $showLines = $showLine !== false;

    // A checked key whose node loads later is posted by an input of its own, which Alpine takes away when the node is there. The input is disabled until
    // Alpine knows it: a script from before it would go on to post a key that was unticked. Without scripts, and without nodes, nothing can be unticked.
    // Without a `name` it posts nothing, and the key is still in the list of the `check` event.
    $unplaced = count($later) - count($under);
@endphp
{{-- A tree role without tree items is an error for a screen reader, so the text stands alone. --}}
@if ($nodes === [])
<div {{ $attributes->class('i-tree px-1 py-2 text-sm text-ink-muted')->merge(['id' => $id]) }} data-part="empty">{{ filled((string) $empty) ? $empty : __('ispa-element::element.tree.empty') }}@foreach (filled($postName) ? $later : [] as $key)<input type="hidden" name="{{ $postName }}" value="{{ $key }}">@endforeach</div>
@else
<div {{ $attributes->class('i-tree')->merge([
    'id' => $id,
    'role' => 'tree',
    'data-block' => $blockNode ? 'true' : null,
    'aria-multiselectable' => null,
    'data-unplaced' => $unplaced ?: null,
    'x-data' => "ispaTree({$config})",
]) }}>
@foreach ($later as $key)
<input type="hidden" @if (filled($postName)) name="{{ $postName }}" @endif value="{{ $key }}" data-part="unloaded" disabled>
@if (filled($postName))
<noscript><input type="hidden" name="{{ $postName }}" value="{{ $key }}"></noscript>
@endif
@endforeach
@foreach ($rows as $row)
@for ($i = 0; $i < $row['close']; $i++)
</div></div>
@endfor
@if ($row['tpl'])
<template data-part="node">
@endif
<div role="treeitem" class="outline-0" data-key="{{ $row['key'] }}"
    aria-level="{{ $row['level'] + 1 }}" aria-setsize="{{ $row['size'] }}" aria-posinset="{{ $row['pos'] }}"
    @if ($row['canExpand']) aria-expanded="{{ $row['open'] ? 'true' : 'false' }}" @endif
    aria-selected="{{ $row['selected'] ? 'true' : 'false' }}"
    @if ($checkable) aria-checked="{{ $row['state'] }}" @endif
    @if ($row['disabled']) aria-disabled="true" @endif
    tabindex="{{ $row['key'] === $tabKey ? '0' : '-1' }}">
    <div @class([
        'flex min-h-6 items-center rounded-md text-sm text-ink',
        '[[role=treeitem]:focus-visible>&]:outline-2 [[role=treeitem]:focus-visible>&]:-outline-offset-2 [[role=treeitem]:focus-visible>&]:outline-focus',
        'w-full min-h-8 [[aria-selected=true]>&]:bg-primary-soft [[aria-selected=true]>&]:text-primary-ink [[aria-selected=true]>&]:hover:bg-primary-soft' => $blockNode,
        'hover:bg-surface-hover' => $blockNode && ! $row['disabled'],
        'w-fit max-w-full' => ! $blockNode,
        'cursor-not-allowed text-ink-faint' => $row['disabled'],
        'cursor-pointer' => ! $row['disabled'],
    ]) data-part="row" data-focus-ring>
        @if ($checkable && filled($postName))
            <input type="hidden" name="{{ $postName }}" value="{{ $row['key'] }}" @disabled($row['state'] !== 'true')>
        @endif
        @for ($n = 0; $n < $row['level']; $n++)
            <span @class(['ml-3 w-3 shrink-0 self-stretch', 'border-l border-border' => $showLines]) data-part="indent" aria-hidden="true"></span>
        @endfor
        <span class="flex size-6 shrink-0 items-center justify-center text-ink-faint" @if (! $row['canExpand']) data-leaf="true" @endif data-label-expand="{{ __('ispa-element::element.tree.expand') }}" data-label-collapse="{{ __('ispa-element::element.tree.collapse') }}" data-part="switcher">
            <svg class="size-3.5 animate-spin motion-reduce:animate-none" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" role="img" aria-label="{{ __('ispa-element::element.tree.loading') }}" data-part="loading" hidden><path d="M10 2.5a7.5 7.5 0 1 0 7.5 7.5" /></svg>
            @if ($row['canExpand'])
                <svg class="size-3.5 transition-transform duration-fast motion-reduce:transition-none [[aria-expanded=true]>*>*>&]:rotate-90" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-part="arrow"><path d="M8 5l5 5-5 5" /></svg>
            @endif
        </span>
        @if ($checkable)
            <span class="mr-1.5 flex size-4 shrink-0 items-center justify-center rounded-sm inset-ring inset-ring-border-strong [[aria-checked=true]>*>&]:bg-primary [[aria-checked=true]>*>&]:text-on-primary [[aria-checked=true]>*>&]:inset-ring-primary [[aria-checked=mixed]>*>&]:bg-primary [[aria-checked=mixed]>*>&]:text-on-primary [[aria-checked=mixed]>*>&]:inset-ring-primary" data-part="checkbox">
                <svg class="hidden size-3 [[aria-checked=true]>*>*>&]:block" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10.5l4 4 8-9" /></svg>
                <svg class="hidden size-3 [[aria-checked=mixed]>*>*>&]:block" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M5 10h10" /></svg>
            </span>
        @endif
        <span @class([
            'min-w-0 break-words rounded-md px-1 py-0.5',
            '[[aria-selected=true]>*>&]:bg-primary-soft [[aria-selected=true]>*>&]:text-primary-ink [[aria-selected=true]>*>&]:hover:bg-primary-soft' => ! $blockNode,
            'hover:bg-surface-hover' => ! $blockNode && ! $row['disabled'],
        ]) data-part="title">{{ $row['title'] }}</span>
        @if (filled($loadUrl))
            <span class="ml-2 text-xs text-danger" role="alert" data-part="error" hidden></span>
        @endif
    </div>
@if ($row['tpl'])
    <div role="group" hidden></div>
</div>
</template>
@elseif ($row['canExpand'])
    <div role="group" @if (! $row['open']) hidden @endif data-part="group">
@else
</div>
@endif
@endforeach
@for ($i = 0; $i < $trailing; $i++)
</div></div>
@endfor
</div>
@endif
