{{--
  What it does: Field that chooses a path through a tree of options, one column per level, with search and several paths at once.
  How to use it: props name, value (or modelValue), options, fieldNames, changeOnSelect, multiple, showSearch, allowClear, placeholder, disabled, notFoundContent, size, status; slots none.
  `options` is a list of nodes ['value' => ..., 'label' => ..., 'children' => [...], 'disabled' => ..., 'isLeaf' => ...] (`fieldNames` renames value, label and children).
  `value` is a path of values ([2, 22]); with `multiple` a list of paths ([[2], [1, 13]]; a path to a branch stands for every leaf under it).
  What each state posts (the server reads both):
    - Without JavaScript the view is a native `<select>` of the leaf paths with the labels joined by " / " (every node with
      `change-on-select`). The option value is the path of values, each one rawurlencode()d and joined with "/" (`2/22`), and
      the select posts it as ONE `name` value (single) or as `name[]` entries, one per path (`multiple`). Decode with
      `array_map('rawurldecode', explode('/', $value))`.
    - With Alpine (`ispaCascader`) the select is removed and replaced by the multi-column field. It posts the path as
      hidden `name[]` inputs, one per level (`area[]=2&area[]=22`), and with `multiple` one group per path
      (`area[0][]=1&area[0][]=13`, `area[1][]=2`). With nothing chosen it posts an empty `name`.
  Refill: `old('name')` and `value` take a path key string, a flat path, or a list of either; a path the tree no longer has is dropped.
  Both states are final without Alpine: the closed panel is empty and `hidden`, the enhanced field waits `hidden` until Alpine reveals it. A page attribute such as `id` or `data-testid` is written on both controls: the select leaves when Alpine runs, so only the combobox keeps it.
  `class` and `style` go to the root, `x-*` and `@*` attributes too; every other attribute to the control.
  Footprint: fluid, min-width 160px (w-48 unless the page sets a width); full width inside a form item, height 24px xs, 28px sm, 32px base, 36px md, 40px lg; multiple grows with its tags.
  Vue twin: i-cascader. Not supported from Blade: `showSearch` as an object (a filter function cannot cross), the `search`
  and `dropdownVisibleChange` props-as-events (Alpine dispatches `change`, `search` and `dropdownvisiblechange` on the root).
--}}
@props([
    'name' => null,
    'value' => null,
    'modelValue' => null,
    'options' => [],
    'fieldNames' => [],
    'changeOnSelect' => false,
    'multiple' => false,
    'showSearch' => false,
    'allowClear' => true,
    'placeholder' => '',
    'disabled' => false,
    'notFoundContent' => '',
    'size' => 'base',
    'status' => '',
])
@php
    use IspaTech\Element\Blade\Support;

    // A bare attribute (`multiple`, `disabled`) arrives as true; `false` and 'false' mean off.
    $on = fn ($flag) => ! in_array($flag, [false, null, 'false', 0, '0'], true);
    $disabled = $on($disabled);
    $multiple = $on($multiple);
    $changeOnSelect = $on($changeOnSelect);
    $searchable = $on($showSearch);
    $allowClear = $on($allowClear);
    $size = Support::controlSize((string) $size);
    $placeholder = (string) $placeholder;
    $names = array_merge(['label' => 'label', 'value' => 'value', 'children' => 'children'], is_array($fieldNames) ? $fieldNames : []);

    // The options as nodes with fixed field names, the typed values kept.
    $build = function (iterable $list) use (&$build, $names): array {
        $out = [];
        foreach ($list as $raw) {
            $kids = data_get($raw, $names['children']);
            $out[] = [
                'value' => data_get($raw, $names['value']),
                'label' => (string) data_get($raw, $names['label'], ''),
                'disabled' => data_get($raw, 'disabled') === true,
                'children' => data_get($raw, 'isLeaf') !== true && is_iterable($kids) ? $build($kids) : [],
            ];
        }

        return $out;
    };
    $tree = $build(is_iterable($options) ? $options : []);

    // A path of values as the option value: each one encoded, joined with "/".
    $encode = fn (array $path): string => implode('/', array_map(fn ($item) => rawurlencode((string) $item), $path));
    // A posted or given path (a key string, or a flat list) as the typed path of the tree, or null when the tree has no such path.
    $resolve = function (mixed $given) use ($tree): ?array {
        if (is_string($given) || is_int($given)) {
            $given = array_map('rawurldecode', explode('/', (string) $given));
        }
        if (! is_array($given) || $given === []) {
            return null;
        }
        $level = $tree;
        $path = [];
        foreach (array_values($given) as $item) {
            if (is_array($item) || is_object($item)) {
                return null;
            }
            $hit = null;
            foreach ($level as $node) {
                if ((string) $node['value'] === (string) $item) {
                    $hit = $node;
                    break;
                }
            }
            if ($hit === null) {
                return null;
            }
            $path[] = $hit['value'];
            $level = $hit['children'];
        }

        return $path;
    };

    $field = Support::field($name, $value ?? $modelValue);
    $describedby = collect([$attributes->get('aria-describedby'), $field['describedby']])->filter()->implode(' ') ?: null;
    $given = $field['value'];
    if ($multiple) {
        $paths = array_values(array_filter(array_map($resolve, is_array($given) ? array_values($given) : [])));
    } else {
        $one = $resolve($given);
        $paths = $one ? [$one] : [];
    }
    $chosenKeys = array_map($encode, $paths);
    $isChosen = function (string $key) use ($chosenKeys, $multiple): bool {
        foreach ($chosenKeys as $chosen) {
            if ($key === $chosen || ($multiple && str_starts_with($key, $chosen.'/'))) {
                return true;
            }
        }

        return false;
    };

    // The native options: every leaf path (every node with change-on-select, single only).
    $rows = [];
    $walk = function (array $list, array $values, array $labels, bool $off) use (&$walk, &$rows, $changeOnSelect, $multiple, $encode): void {
        foreach ($list as $node) {
            $path = [...$values, $node['value']];
            $trail = [...$labels, $node['label']];
            $blocked = $off || $node['disabled'];
            if ($node['children'] === [] || ($changeOnSelect && ! $multiple)) {
                $rows[] = ['key' => $encode($path), 'label' => implode(' / ', $trail), 'disabled' => $blocked];
            }
            $walk($node['children'], $path, $trail, $blocked);
        }
    };
    $walk($tree, [], [], false);

    $postName = $name === null || $name === '' ? null : (string) $name;
    $selectName = $postName === null ? null : ($multiple && ! str_ends_with($postName, '[]') ? $postName.'[]' : $postName);
    $hasValue = $paths !== [];
    $state = (string) $status !== '' ? (string) $status : ($field['invalid'] ? 'error' : '');
    $tone = $disabled ? Support::FIELD_TONE['default'] : (Support::FIELD_TONE[$state] ?? Support::FIELD_TONE['default']);
    $panelId = Support::id('cascader');
    $label = $attributes->get('aria-label') ?? ($placeholder !== '' ? $placeholder : null);
    $emptyText = (string) $notFoundContent !== '' ? (string) $notFoundContent : __('ispa-element::element.cascader.empty');

    $pageClass = (string) $attributes->get('class', '');
    $setsWidth = (bool) preg_match('/(?:^|\s)!?(?:[\w-]+:)*(?:w-|size-|flex-|grow|basis-)/', $pageClass);
    $boundsWidth = (bool) preg_match('/(?:^|\s)!?(?:[\w-]+:)*(?:min-w-|max-w-)/', $pageClass);
    $widthDefault = $setsWidth || $boundsWidth ? '' : 'w-48 min-w-40 in-[.i-form-item]:w-full in-[.i-form-item]:min-w-0';
    // Literal class names so the Tailwind scanner finds them.
    $minHeight = ['xs' => 'min-h-6', 'sm' => 'min-h-7', 'base' => 'min-h-8', 'md' => 'min-h-9', 'lg' => 'min-h-10'][$size];
    $padding = ['xs' => 'pl-2 pr-1.5', 'sm' => 'pl-2 pr-1.5', 'base' => 'pl-[11px] pr-2', 'md' => 'pl-3 pr-2', 'lg' => 'pl-3 pr-2.5'][$size];
    $rootClass = 'i-cascader group/cascader relative inline-flex min-w-0 align-middle '.($multiple ? $minHeight : Support::CONTROL_HEIGHT[$size]).' '
        .Support::FIELD_TEXT[$size].' '.$widthDefault;
    $boxClass = 'flex min-w-0 flex-1 items-center gap-1 '.Support::FIELD_BOX.' '.Support::FIELD_RADIUS[$size].' '.$padding.' '.$tone.' '
        .($disabled ? Support::FIELD_DISABLED : 'cursor-pointer').($multiple ? ' flex-wrap py-[3px]' : '');
    $arrow = '<svg class="size-3.5 transition-transform duration-fast motion-reduce:transition-none group-data-open/cascader:rotate-180" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-part="arrow"><path d="M5 8l5 5 5-5" /></svg>';
    $closeIcon = '<svg class="size-3" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="'.Support::CLOSE_ICON.'" /></svg>';
    $removeLabel = __('ispa-element::element.cascader.remove');

    // What Alpine reads back.
    $config = json_encode([
        'options' => $tree,
        'value' => $multiple ? $paths : ($paths[0] ?? null),
        'name' => $postName === null ? null : preg_replace('/\[\]$/', '', $postName),
        'multiple' => $multiple,
        'changeOnSelect' => $changeOnSelect,
        'showSearch' => $searchable,
        'allowClear' => $allowClear,
        'disabled' => $disabled,
    ]);
@endphp
<span {{ $attributes->filter(fn ($v, $k) => $k === 'class' || $k === 'style' || str_starts_with($k, 'x-') || str_starts_with($k, '@'))->class([$rootClass])->merge([
    'x-data' => "ispaCascader({$config})",
]) }} data-size="{{ $size }}" @if ($hasValue) data-has-value @endif>
    {{-- Without JavaScript: a native select of the paths. Alpine switches it off and shows the field below. --}}
    <span class="{{ $boxClass }}" data-part="native" data-focus-ring>
        <select
            {{ $attributes->except(['class', 'style', 'aria-describedby'])->filter(fn ($v, $k) => ! (str_starts_with($k, 'x-') || str_starts_with($k, '@')))->class(['h-full w-full min-w-0 flex-1 appearance-none bg-transparent p-0 outline-none disabled:cursor-not-allowed', Support::NATIVE_CONTROL_RESET, 'cursor-pointer' => ! $disabled, 'text-inherit' => $hasValue, 'text-ink-faint [&>option]:text-ink' => ! $hasValue && ! $multiple])->merge([
                'name' => $selectName,
                'aria-invalid' => $state === 'error' ? 'true' : null,
                'aria-describedby' => $describedby,
            ]) }}
            @if ($multiple) multiple @endif
            @disabled($disabled)
        >
            @if (! $multiple)
                <option value="" @selected(! $hasValue)>{{ $placeholder }}</option>
            @endif
            @foreach ($rows as $row)
                <option value="{{ $row['key'] }}" @selected($isChosen($row['key'])) @disabled($row['disabled'])>{{ $row['label'] }}</option>
            @endforeach
        </select>
        @if (! $multiple)
            <span class="pointer-events-none flex size-4 shrink-0 items-center justify-center text-ink-faint" data-part="suffix">{!! str_replace(' group-data-open/cascader:rotate-180', '', $arrow) !!}</span>
        @endif
    </span>

    {{-- With Alpine: the combobox, the tags of several paths, the clear button. --}}
    <span class="{{ $boxClass }}" data-part="field" data-focus-ring hidden @if ($disabled) aria-disabled="true" @endif>
        @if ($multiple)
            <span class="contents" data-part="tag-list"></span>
            <template data-part="tag-template">
                <span class="inline-flex h-6 max-w-full items-center gap-1 rounded-sm bg-surface-sunken pl-2 pr-1 text-xs text-ink" data-part="tag"><span class="truncate" data-part="tag-label"></span><button type="button" tabindex="-1" class="flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-sm text-ink-faint hover:text-ink" aria-label="{{ $removeLabel }}" data-part="tag-remove">{!! $closeIcon !!}</button></span>
            </template>
        @endif
        <span class="relative flex min-w-0 flex-1 items-center {{ $multiple ? 'min-w-10' : '' }}">
            <span class="pointer-events-none absolute inset-0 flex items-center truncate" data-part="value" hidden></span>
            <span class="pointer-events-none absolute inset-0 flex items-center truncate text-ink-faint" data-part="placeholder" @if ($placeholder === '') hidden @endif>{{ $placeholder }}</span>
            <input
                {{ $attributes->except(['class', 'style', 'aria-describedby'])->filter(fn ($v, $k) => ! (str_starts_with($k, 'x-') || str_starts_with($k, '@')))->class(['h-full w-0 min-w-0 flex-1 bg-transparent p-0 text-inherit outline-none disabled:cursor-not-allowed', Support::NATIVE_CONTROL_RESET, 'cursor-pointer caret-transparent' => ! $searchable])->merge([
                    'type' => 'text',
                    'role' => 'combobox',
                    'autocomplete' => 'off',
                    'aria-haspopup' => 'tree',
                    'aria-expanded' => 'false',
                    'aria-controls' => $panelId,
                    'aria-autocomplete' => $searchable ? 'list' : null,
                    'aria-invalid' => $state === 'error' ? 'true' : null,
                    'aria-describedby' => $describedby,
                    'aria-label' => $label,
                    'value' => '',
                ]) }}
                data-part="input"
                @if (! $searchable) readonly @endif
                @disabled($disabled)
            />
        </span>
        <span class="flex size-4 shrink-0 items-center justify-center text-ink-faint" data-part="suffix">
            @if ($allowClear && ! $disabled)
                <button type="button" tabindex="-1" class="hidden size-4 cursor-pointer items-center justify-center rounded-full group-hover/cascader:group-data-has-value/cascader:flex hover:text-ink-muted" aria-label="{{ __('ispa-element::element.cascader.clear') }}" data-part="clear">
                    <svg class="size-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="{{ Support::CLOSE_ICON }}" /></svg>
                </button>
            @endif
            {!! str_replace('class="size-3.5 ', 'class="size-3.5 '.($allowClear && ! $disabled ? 'group-hover/cascader:group-data-has-value/cascader:hidden ' : ''), $arrow) !!}
        </span>
    </span>

    {{-- The posted fields of the enhanced state (Alpine writes them). --}}
    <span class="contents" data-part="inputs"></span>

    <div
        id="{{ $panelId }}"
        class="i-cascader-panel fixed top-0 left-0 z-2100 max-w-[calc(100vw-1rem)] animate-fade-in not-data-placement:invisible rounded-lg bg-surface text-sm text-ink shadow-lg inset-ring inset-ring-border expressive:animate-pop-in expressive:[animation-duration:160ms] expressive:data-[placement^=top]:origin-bottom expressive:data-[placement^=bottom]:origin-top depth:bg-glass depth:backdrop-blur-md depth:inset-ring-glass-line depth:shadow-lift"
        role="tree"
        @if ($multiple) aria-multiselectable="true" @endif
        @if (filled($label)) aria-label="{{ $label }}" @endif
        data-class-column="max-h-64 min-w-32 shrink-0 overflow-y-auto border-border p-1 not-last:border-r"
        data-class-results="max-h-64 min-w-40 overflow-y-auto p-1"
        data-class-active="bg-surface-hover"
        data-class-chosen="font-semibold text-primary-ink"
        data-class-enabled="cursor-pointer hover:bg-surface-hover"
        data-class-disabled="cursor-not-allowed text-ink-faint"
        data-class-box-off="inset-ring-border-strong"
        data-class-box-on="bg-primary text-on-primary inset-ring-primary"
        hidden
    >
        <div class="px-3 py-4 text-center text-sm text-ink-faint" data-part="empty" hidden>{{ $emptyText }}</div>
        <div class="flex max-w-full overflow-x-auto" data-part="columns"></div>
        <div data-part="results" hidden></div>
    </div>

    <template data-part="row-template">
        <div class="flex min-h-8 items-center gap-2 rounded-md px-3 text-ink" role="treeitem">
            <span class="flex size-4 shrink-0 items-center justify-center rounded-sm inset-ring" data-part="checkbox" hidden>
                <svg class="size-3" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-part="check" hidden><path d="M4 10.5l4 4 8-9" /></svg>
                <svg class="size-3" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true" data-part="mixed" hidden><path d="M5 10h10" /></svg>
            </span>
            <span class="min-w-0 flex-1 truncate" data-part="label"></span>
            <svg class="size-3.5 shrink-0 text-ink-faint" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-part="chevron" hidden><path d="M8 5l5 5-5 5" /></svg>
        </div>
    </template>
</span>
