{{--
  What it does: Field that chooses one or several options from a list, with search, tags, option groups and long lists.
  How to use it: props name, value (or modelValue), options, mode, multiple, placeholder, disabled, allowClear, showSearch, optionFilterProp, loading, notFoundContent, tokenSeparators, size, status; slots default (`<x-ispa::select-option>`, `<x-ispa::select-opt-group>`).
  `options` is a list of ['label' => ..., 'value' => ..., 'disabled' => ...], of groups ['label' => ..., 'options' => [...]], or of plain values.
  Without `show-search`, `multiple` and `mode="tags"` it draws a native `<select>` (it posts under `name`, no JavaScript, the phone's own picker);
  with any of them it draws the combobox, which Alpine (`ispaSelect`) drives, and one hidden input per value (`name="tags[]"` for several).
  Both are in their final state without Alpine. `class` and `style` go to the root, `x-*` and `@*` attributes to the root of the combobox, every other attribute to the control.
  An option of the `options` array may carry `description` (a second line) and `avatar` (an image URL, or '' for initials): the combobox draws it as a two-line row with a 24px picture, shows the small picture in a tag, and its search also matches the label and the description. The native `<select>` shows the label only.
  With `remote` (an address) the options come from a server as JSON for the typed text: see "Options of a server" in the contract. `options` then has the chosen
  ones only, best as a function of their values; props remoteParam, remoteMap, minLength, debounce.
  A value that is not in the list shows as itself. Not supported: fieldNames, filterOption as a function, labelInValue, maxTagCount, optionsFor, slots option, tagRender and notFoundContent, events (Alpine dispatches `change` and `search` on the root).
  Footprint: fluid, min-width 120px; full width inside a form item (no minimum there), height 24px xs, 28px sm, 32px base, 36px md, 40px lg; multiple grows with its tags.
  Vue twin: i-select.
--}}
@props([
    'name' => null,
    'value' => null,
    'modelValue' => null,
    'options' => null,
    'mode' => '',
    'multiple' => false,
    'placeholder' => '',
    'disabled' => false,
    'allowClear' => false,
    'showSearch' => false,
    'optionFilterProp' => 'value',
    'loading' => false,
    'notFoundContent' => '',
    'tokenSeparators' => [],
    'size' => 'base',
    'status' => '',
    'remote' => null,
    'remoteParam' => 'q',
    'remoteMap' => [],
    'minLength' => 0,
    'debounce' => 300,
])
@php
    use IspaTech\Element\Blade\Choices;
    use IspaTech\Element\Blade\Options;
    use IspaTech\Element\Blade\Support;

    // A bare attribute (`multiple`, `disabled`) arrives as true; `false` and 'false' mean off.
    $on = fn ($flag) => ! in_array($flag, [false, null, 'false', 0, '0'], true);
    $disabled = $on($disabled);
    $allowClear = $on($allowClear);
    $loading = $on($loading);
    $tags = $mode === 'tags';
    $several = $tags || $mode === 'multiple' || $on($multiple);
    $remote = filled($remote) ? (string) $remote : null;
    $searchable = $on($showSearch) || $tags || $remote !== null;
    $combo = $several || $searchable;
    $size = Support::controlSize((string) $size);
    $placeholder = (string) $placeholder;

    // Every option, from the prop or from the children, which wrote themselves into the slot as markers.
    $labels = $options instanceof \Closure ? $options : null;
    $entries = $labels ? [] : (is_iterable($options) ? Options::fromArray($options) : Options::read((string) $slot));
    $field = Support::field($name, $value ?? $modelValue);
    $known = [];
    foreach ($entries as $entry) {
        $known[$entry['value']] = $entry;
    }
    // An empty text is a value only when an option has it ("All"); otherwise it means nothing chosen.
    $takesEmpty = isset($known['']);
    $given = $field['value'];
    $dotName = Support::dotName($name);
    $old = $dotName !== null && app()->bound('session') ? (array) Support::old() : [];
    if ($dotName !== null && \Illuminate\Support\Arr::has($old, $dotName)) {
        // Laravel turns a posted '' into null.
        $given = ! $several && $given === null && $takesEmpty ? '' : $given;
    } elseif ($several && in_array($dotName, (array) ($old[Choices::MARKER] ?? []), true)) {
        // An emptied list posts nothing. The marker field says this select was in the last request, so it stays empty.
        $given = [];
    }
    $chosen = array_values(array_filter(array_map(fn ($item) => is_bool($item) ? ($item ? '1' : '0') : (string) $item, \Illuminate\Support\Arr::wrap($given)), fn ($item) => $item !== '' || $takesEmpty));
    if (! $several) {
        $chosen = array_slice($chosen, 0, 1);
    }
    // A function gives the options of the chosen values, whether they come from the record or from the last request.
    foreach ($labels && $chosen !== [] ? Options::fromArray($labels($chosen)) : [] as $entry) {
        $entries[] = $entry;
        $known[$entry['value']] ??= $entry;
    }
    $state = (string) $status !== '' ? (string) $status : ($field['invalid'] ? 'error' : '');
    $tone = $disabled ? Support::FIELD_TONE['default'] : (Support::FIELD_TONE[$state] ?? Support::FIELD_TONE['default']);

    $pageClass = (string) $attributes->get('class', '');
    $setsWidth = (bool) preg_match('/(?:^|\s)!?(?:[\w-]+:)*(?:w-|size-|flex-|grow|basis-)/', $pageClass);
    $boundsWidth = (bool) preg_match('/(?:^|\s)!?(?:[\w-]+:)*(?:min-w-|max-w-)/', $pageClass);
    $widthDefault = $setsWidth || $boundsWidth ? '' : 'min-w-[120px] in-[.ant-form-item]:min-w-0 in-[.i-form-item]:min-w-0';
    // Literal class names so the Tailwind scanner finds them.
    $minHeight = ['xs' => 'min-h-6', 'sm' => 'min-h-7', 'base' => 'min-h-8', 'md' => 'min-h-9', 'lg' => 'min-h-10'][$size];
    $padding = ['xs' => 'pl-2 pr-1.5', 'sm' => 'pl-2 pr-1.5', 'base' => 'pl-[11px] pr-2', 'md' => 'pl-3 pr-2', 'lg' => 'pl-3 pr-2.5'][$size];
    // Several values: the arrow is out of the flow, so that it does not wrap with the tags, and the field keeps room for it. As in the recipe of the core.
    if ($several) {
        $padding = ['xs' => 'ps-2 pe-7', 'sm' => 'ps-2 pe-7', 'base' => 'ps-[11px] pe-7', 'md' => 'ps-3 pe-7', 'lg' => 'ps-3 pe-7'][$size];
    }
    $arrowPlace = $several ? 'absolute inset-y-0 end-2 my-auto' : '';
    $tagSize = ['xs' => 'h-4.5 text-xs', 'sm' => 'h-5.5 text-xs', 'base' => 'h-6 text-xs', 'md' => 'h-7 text-xs', 'lg' => 'h-8 text-sm'][$size];
    $tagLine = ['xs' => 'min-h-4.5', 'sm' => 'min-h-5.5', 'base' => 'min-h-6', 'md' => 'min-h-7', 'lg' => 'min-h-8'][$size];
    $rootClass = 'i-select group/select relative inline-flex min-w-0 align-middle in-[.ant-form-item]:w-full in-[.i-form-item]:w-full '
        .($several ? $minHeight : Support::CONTROL_HEIGHT[$size]).' '.Support::FIELD_TEXT[$size].' '.$widthDefault;
    $selectorClass = 'flex min-w-0 flex-1 items-center gap-1 '.Support::FIELD_BOX.' '.Support::FIELD_RADIUS[$size].' '.$padding.' '.$tone.' '
        .($disabled ? Support::FIELD_DISABLED : 'cursor-pointer').($several ? ' relative flex-wrap py-[3px]' : '');
    $arrow = '<svg class="size-3.5 transition-transform duration-fast motion-reduce:transition-none" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-part="arrow"><path d="M5 8l5 5 5-5" /></svg>';
@endphp
@if (! $combo)
    @php
        // A chosen value the list does not have still shows, as itself.
        $extra = array_values(array_filter($chosen, fn ($item) => ! isset($known[$item])));
        foreach ($extra as $item) {
            $entries[] = ['value' => $item, 'label' => $item, 'disabled' => false, 'group' => '', 'html' => null];
        }
        // The prompt: an empty option, which is chosen while nothing is, and is not a value when it is only a prompt.
        // An option with an empty value takes its place once something is chosen.
        $prompt = $chosen === [] || (! $takesEmpty && ($placeholder !== '' || $allowClear));
        $groups = [];
        foreach ($entries as $entry) {
            if ($groups === [] || end($groups)['label'] !== $entry['group']) {
                $groups[] = ['label' => $entry['group'], 'entries' => []];
            }
            $groups[count($groups) - 1]['entries'][] = $entry;
        }
    @endphp
    <span {{ $attributes->only(['class', 'style'])->class([$rootClass]) }} data-size="{{ $size }}">
        <span class="{{ $selectorClass }}" data-part="selector" data-focus-ring>
            <select
                {{ $attributes->except(['class', 'style', 'aria-describedby'])->class(['h-full w-full min-w-0 flex-1 appearance-none bg-transparent p-0 outline-none disabled:cursor-not-allowed', Support::NATIVE_CONTROL_RESET, 'cursor-pointer' => ! $disabled, 'text-inherit' => $chosen !== [], 'text-ink-faint [&>option]:text-ink [&>optgroup]:text-ink' => $chosen === []])->merge([
                    'id' => Support::id('select'),
                    'name' => $name,
                    'aria-invalid' => $state === 'error' ? 'true' : null,
                    'aria-describedby' => collect([$attributes->get('aria-describedby'), $field['describedby']])->filter()->implode(' ') ?: null,
                    'aria-busy' => $loading ? 'true' : null,
                ]) }}
                @disabled($disabled)
            >
                @if ($prompt)
                    <option value="" @selected($chosen === []) @disabled(! $allowClear) @if (! $allowClear) hidden @endif>{{ $placeholder }}</option>
                @endif
                @foreach ($groups as $group)
                    @if ($group['label'] !== '')
                        <optgroup label="{{ $group['label'] }}">
                    @endif
                    @foreach ($group['entries'] as $entry)
                        <option value="{{ $entry['value'] }}" @selected(in_array($entry['value'], $chosen, true)) @disabled($entry['disabled'])>{{ $entry['label'] }}</option>
                    @endforeach
                    @if ($group['label'] !== '')
                        </optgroup>
                    @endif
                @endforeach
            </select>
            <span class="flex size-4 shrink-0 items-center justify-center text-ink-faint pointer-events-none" data-part="suffix">
                @if ($loading)
                    <span class="size-3 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none" aria-hidden="true" data-part="loading"></span>
                @else
                    {!! $arrow !!}
                @endif
            </span>
        </span>
    </span>
@else
    @php
        $listId = Support::id('select');
        // The input stays empty, so its description carries the chosen labels to assistive technology.
        $describedby = trim($attributes->get('aria-describedby', '').' '.$listId.'-value '.$field['describedby']);
        $multiSelect = $several;
        $postName = $name === null || $name === '' ? null : ($several && ! str_ends_with((string) $name, '[]') ? $name.'[]' : (string) $name);
        $labelOf = fn (string $item) => $known[$item]['label'] ?? $item;
        $hasValue = $chosen !== [];
        $stagger = 'expressive:animate-fade-in expressive:[animation-duration:120ms] expressive:[animation-delay:calc(var(--i)*15ms)]';
        $tagClass = 'inline-flex max-w-full items-center gap-1 rounded-sm bg-surface-sunken pl-2 pr-1 text-ink '.$tagSize;
        $removeLabel = __('ispa-element::element.select.remove');
        $rich = collect($entries)->contains(fn ($e) => ($e['description'] ?? '') !== '' || ($e['avatar'] ?? null) !== null) || ($remote !== null && isset($remoteMap['description']));
        $rowBase = 'flex '.($rich ? 'h-12' : 'h-8').' cursor-pointer items-center gap-2 rounded-md px-3';
        $initials = fn (string $label) => collect(preg_split('/\s+/u', trim($label), -1, PREG_SPLIT_NO_EMPTY))->take(2)->map(fn ($word) => mb_strtoupper(mb_substr($word, 0, 1)))->implode('');
        // The picture of an option: the image, or the initials when the avatar is ''. `$small` is the 16px tag size.
        $avatarHtml = function (array $e, bool $small) use ($initials): string {
            $avatar = $e['avatar'] ?? null;
            if ($avatar === null) {
                return '';
            }
            if ($avatar !== '') {
                return '<img src="'.e($avatar).'" alt="" class="'.($small ? '-ml-1 size-4' : 'size-6').' shrink-0 rounded-full object-cover" loading="lazy" data-part="'.($small ? 'tag-avatar' : 'option-avatar').'">';
            }

            return '<span class="'.($small ? '-ml-1 size-4 text-[8px]' : 'size-6 text-[10px]').' grid shrink-0 place-items-center rounded-full bg-primary-soft font-semibold text-primary-ink" aria-hidden="true" data-part="'.($small ? 'tag-avatar' : 'option-avatar').'">'.e($initials($e['label'])).'</span>';
        };
        $closeIcon = '<svg class="size-3" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="'.Support::CLOSE_ICON.'" /></svg>';
        $tagHtml = fn (string $label, string $item) => '<span class="'.$tagClass.'" data-part="tag" data-value="'.e($item).'">'.(isset($known[$item]) ? $avatarHtml($known[$item], true) : '').'<span class="truncate" data-part="tag-label">'.e($label).'</span>'
            .($disabled ? '' : '<button type="button" tabindex="-1" class="flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-sm text-ink-faint hover:text-ink" aria-label="'.e($removeLabel).'" data-part="tag-remove">'.$closeIcon.'</button>').'</span>';
        // What Alpine reads back: the values, and how the control behaves.
        $config = \IspaTech\Element\Blade\Js::from([
            'value' => $several ? $chosen : ($chosen[0] ?? null),
            'multiple' => $several,
            'tags' => $tags,
            'searchable' => $searchable,
            'name' => $postName,
            'disabled' => $disabled,
            'allowClear' => $allowClear,
            'separators' => array_values((array) $tokenSeparators),
            'filterProp' => $optionFilterProp === 'children' ? 'label' : (string) $optionFilterProp,
            'rich' => $rich,
            'remote' => $remote === null ? null : [
                'url' => $remote,
                'param' => (string) $remoteParam,
                'min' => (int) $minLength,
                'wait' => (int) $debounce,
                'map' => (object) $remoteMap,
                'texts' => [
                    'loading' => __('ispa-element::element.select.loading'),
                    'error' => __('ispa-element::element.select.error'),
                    'short' => trans_choice('ispa-element::element.select.short', (int) $minLength, ['count' => (int) $minLength]),
                ],
            ],
        ]);
        $first = $chosen[0] ?? null;
        $firstEntry = $first !== null ? ($known[$first] ?? ['label' => $first, 'html' => null]) : null;
        $emptyText = (string) $notFoundContent !== '' ? (string) $notFoundContent : __('ispa-element::element.select.empty');
    @endphp
    <span {{ $attributes->filter(fn ($v, $k) => $k === 'class' || $k === 'style' || str_starts_with($k, 'x-') || str_starts_with($k, '@'))->class([$rootClass])->merge([
        'x-data' => "ispaSelect({$config})",
        'x-modelable' => 'model',
    ]) }} data-size="{{ $size }}" @if ($hasValue) data-has-value @endif>
        <span class="{{ $selectorClass }}" data-part="selector" data-focus-ring @if ($disabled) aria-disabled="true" @endif>
            @if ($several)
                <span class="contents" data-part="tag-list">
                    @foreach ($chosen as $item)
                        {!! $tagHtml($labelOf($item), $item) !!}
                    @endforeach
                </span>
                <template data-part="tag-template">{!! $tagHtml('', '') !!}</template>
            @endif
            <span class="relative flex flex-1 items-center {{ $several && $searchable ? 'min-w-10' : 'min-w-0' }} {{ $several ? $tagLine : '' }}">
                @if (! $several)
                    <span class="pointer-events-none absolute inset-0 flex items-center truncate{{ $searchable ? ' group-data-open/select:text-ink-faint' : '' }}" data-part="value" @if (! $hasValue) hidden @endif><span class="truncate">@if ($firstEntry !== null){!! $firstEntry['html'] ?? e($firstEntry['label']) !!}@endif</span></span>
                @endif
                <span class="pointer-events-none absolute inset-0 flex items-center truncate text-ink-faint" data-part="placeholder" @if ($hasValue || $placeholder === '') hidden @endif>{{ $placeholder }}</span>
                <input
                    {{ $attributes->except(['class', 'style', 'aria-describedby'])->filter(fn ($v, $k) => ! (str_starts_with($k, 'x-') || str_starts_with($k, '@')))->class(['h-full w-0 min-w-0 flex-1 bg-transparent p-0 text-inherit outline-none placeholder:opacity-0 disabled:cursor-not-allowed', Support::NATIVE_CONTROL_RESET, 'cursor-pointer caret-transparent' => ! $searchable])->merge([
                        'id' => $listId.'-input',
                        'type' => 'text',
                        'role' => 'combobox',
                        'autocomplete' => 'off',
                        'aria-haspopup' => 'listbox',
                        'aria-expanded' => 'false',
                        'aria-controls' => $listId,
                        'aria-autocomplete' => $searchable ? 'list' : null,
                        'aria-busy' => $loading ? 'true' : null,
                        'aria-invalid' => $state === 'error' ? 'true' : null,
                        'aria-describedby' => $describedby,
                        // Never seen (the placeholder part is), but it names the field when it has no label.
                        'placeholder' => $placeholder !== '' ? $placeholder : null,
                        'data-field' => $dotName,
                        'value' => '',
                    ]) }}
                    data-part="input"
                    @if (! $searchable) readonly @endif
                    @disabled($disabled)
                />
                <span id="{{ $listId }}-value" hidden data-part="value-text">{{ implode(', ', array_map($labelOf, $chosen)) }}</span>
            </span>
            <span class="flex size-4 shrink-0 items-center justify-center text-ink-faint {{ $arrowPlace }}" data-part="suffix">
                @if ($loading)
                    <span class="size-3 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none" aria-hidden="true" data-part="loading"></span>
                @else
                    @if ($allowClear && ! $disabled)
                        <button type="button" tabindex="-1" class="relative hidden size-4 cursor-pointer items-center justify-center rounded-full group-hover/select:group-data-has-value/select:flex before:absolute before:-inset-1 hover:text-ink-muted [@media(hover:none)]:group-data-has-value/select:flex" aria-label="{{ __('ispa-element::element.select.clear') }}" data-part="clear">
                            <svg class="size-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="{{ Support::CLOSE_ICON }}" /></svg>
                        </button>
                    @endif
                    {!! str_replace('class="size-3.5 ', 'class="size-3.5 '.($allowClear && ! $disabled ? 'group-hover/select:group-data-has-value/select:hidden [@media(hover:none)]:group-data-has-value/select:hidden ' : '').'group-data-open/select:rotate-180 ', $arrow) !!}
                @endif
            </span>
        </span>
        @if ($postName !== null && ! $disabled)
            @if ($several)
                {{ Choices::marker($name) }}
                @foreach ($chosen as $item)
                    <input type="hidden" name="{{ $postName }}" value="{{ $item }}" data-part="value-input" />
                @endforeach
            @else
                <input type="hidden" name="{{ $postName }}" value="{{ $chosen[0] ?? '' }}" data-part="value-input" />
            @endif
        @endif
        <div
            id="{{ $listId }}"
            class="i-select-list fixed top-0 left-0 z-2100 max-h-64 animate-fade-in overflow-y-auto not-data-placement:invisible rounded-lg bg-surface p-1 text-sm text-ink shadow-lg inset-ring inset-ring-border forced-colors:border forced-colors:border-[CanvasText] expressive:animate-pop-in expressive:[animation-duration:160ms] expressive:data-[placement^=top]:origin-bottom expressive:data-[placement^=bottom]:origin-top expressive:data-[placement^=left]:origin-right expressive:data-[placement^=right]:origin-left depth:bg-glass depth:backdrop-blur-md depth:inset-ring-glass-line depth:shadow-lift"
            role="listbox"
            @if ($several) aria-multiselectable="true" @endif
            @if (filled($attributes->get('aria-label') ?? $placeholder)) aria-label="{{ $attributes->get('aria-label') ?? $placeholder }}" @endif
            data-class-active="bg-surface-sunken forced-colors:outline-2 forced-colors:-outline-offset-2 forced-colors:outline-[Highlight]"
            data-class-chosen="bg-primary-soft font-semibold"
            @if ($remote !== null) data-class-disabled="cursor-not-allowed text-ink-faint forced-colors:text-[GrayText]" @endif
            hidden
        >
            @if ($remote === null)
                <div class="px-3 py-4 text-center text-ink-faint" data-part="empty" @if ($entries !== []) hidden @endif>{{ $emptyText }}</div>
            @endif
            <div @class(['group-data-stale/select:opacity-50' => $remote !== null]) role="presentation" data-part="rows">
                @php $heading = ''; @endphp
                @foreach ($entries as $index => $entry)
                    @if ($entry['group'] !== $heading)
                        @php $heading = $entry['group']; @endphp
                        @if ($heading !== '')
                            <div class="flex {{ $rich ? 'h-12' : 'h-8' }} items-center px-3 text-xs text-ink-faint" role="presentation" data-part="group" data-group-label="{{ $heading }}">{{ $heading }}</div>
                        @endif
                    @endif
                    @php $isChosen = in_array($entry['value'], $chosen, true); @endphp
                    <div
                        id="{{ $listId }}-option-{{ $index }}"
                        @class([$rowBase, 'cursor-not-allowed text-ink-faint forced-colors:text-[GrayText]' => $entry['disabled'], 'bg-primary-soft font-semibold' => $isChosen, 'pl-6' => $entry['group'] !== '', $stagger => $index < 8])
                        @if ($index < 8) style="--i: {{ $index }}" @endif
                        role="option"
                        aria-selected="{{ $isChosen ? 'true' : 'false' }}"
                        @if ($entry['disabled']) aria-disabled="true" @endif
                        @if (($entry['description'] ?? '') !== '') data-description="{{ $entry['description'] }}" @endif
                        data-value="{{ $entry['value'] }}"
                        data-label="{{ $entry['label'] }}"
                        data-group="{{ $entry['group'] }}"
                    >
                        @if (($entry['avatar'] ?? null) !== null || ($entry['description'] ?? '') !== '')
                            {!! $avatarHtml($entry, false) !!}
                            <span class="min-w-0 flex-1">
                                <span class="block truncate" data-part="option-content">{!! $entry['html'] ?? e($entry['label']) !!}</span>
                                @if (($entry['description'] ?? '') !== '')
                                    <span class="block truncate text-xs font-normal text-ink-muted" data-part="option-description">{{ $entry['description'] }}</span>
                                @endif
                            </span>
                            @if (($entry['avatar'] ?? null) !== null)
                                <template data-part="tag-avatar-template">{!! $avatarHtml($entry, true) !!}</template>
                            @endif
                        @else
                            <span class="min-w-0 flex-1 truncate" data-part="option-content">{!! $entry['html'] ?? e($entry['label']) !!}</span>
                        @endif
                        @if ($several)
                            <svg @class(['size-3.5 shrink-0 text-primary-ink', 'hidden' => ! $isChosen]) viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-part="check"><path d="M3.5 8.5l3 3 6-6.5" /></svg>
                        @endif
                    </div>
                @endforeach
            </div>
            @if ($remote !== null)
                <div class="px-3 py-3 text-center text-ink-faint data-failed:cursor-pointer data-failed:text-ink" role="presentation" data-part="empty" hidden>{{ $emptyText }}</div>
                <template data-part="row-template">
                    <div class="{{ $rowBase }}" role="option" aria-selected="false" data-group="">
                        <span class="min-w-0 flex-1">
                            <span class="block truncate" data-part="option-content"></span>
                            @if ($rich)
                                <span class="block truncate text-xs font-normal text-ink-muted" data-part="option-description"></span>
                            @endif
                        </span>
                        @if ($several)
                            <svg class="hidden size-3.5 shrink-0 text-primary-ink" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-part="check"><path d="M3.5 8.5l3 3 6-6.5" /></svg>
                        @endif
                    </div>
                </template>
            @endif
            @if ($tags)
                <template data-part="option-template">
                    <div class="{{ $rowBase }}" role="option" aria-selected="false" data-value="" data-label="" data-group="" data-created>
                        <span class="min-w-0 flex-1 truncate" data-part="option-content"></span>
                    </div>
                </template>
            @endif
        </div>
        @if ($remote !== null)
            <span class="sr-only" role="status" data-part="live"></span>
        @endif
    </span>
@endif
