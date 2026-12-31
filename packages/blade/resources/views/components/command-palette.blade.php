{{--
  What it does: A search box in a dialog that finds a page or an action as you type and runs it with the keyboard.
  How to use it: props items (a list of ['id' => ..., 'label' => ..., 'group' => ..., 'hint' => ..., 'href' => ..., 'keywords' => [...]]), placeholder, hotkey (default mod+k, empty turns it off), label, open (opens it once the page is ready; modelValue is its Vue name). Open it from a button with $dispatch('ispa-command-palette', { open: true }). Listen for `ispa-select` (detail: id, label, href); a result with an href is also followed.
  Footprint: fixed, up to 36rem wide and 60% of the window high; the list scrolls. The root itself takes no room.
  Vue twin: i-command-palette.
--}}
@props([
    'open' => false,
    'modelValue' => false,
    'items' => [],
    'placeholder' => '',
    'hotkey' => 'mod+k',
    'label' => '',
])
@php
    use IspaTech\Element\Blade\Support;

    $list = array_values(array_filter((array) $items, fn ($item) => is_array($item) && isset($item['label']) && is_string($item['label'])));
    // Groups in the order they first appear; an item with no group goes to the group named ''.
    $groups = [];
    foreach ($list as $index => $item) {
        $groups[(string) ($item['group'] ?? '')][] = $item + ['_i' => $index];
    }
    $uid = Support::id('command-palette');
    $name = $label !== '' ? $label : __('ispa-element::element.command_palette.label');
    $hint = $placeholder !== '' ? $placeholder : __('ispa-element::element.command_palette.placeholder');
    $config = \IspaTech\Element\Blade\Js::from(['hotkey' => (string) $hotkey]);
    $startOpen = $open || $modelValue === true;
@endphp
<div {{ $attributes->class('i-command-palette') }} x-data="ispaCommandPalette({{ $config }})" {{ \IspaTech\Element\Blade\Support::beside($attributes, ['x-on:ispa-command-palette.window' => 'toggle($event.detail)']) }} @if ($startOpen) {{ \IspaTech\Element\Blade\Support::beside($attributes, ['x-init' => '$nextTick(() => open())']) }} @endif>
    <dialog data-part="dialog" class="fixed inset-x-4 top-[12vh] m-0 mx-auto w-auto max-w-xl overflow-hidden rounded-xl bg-surface p-0 text-ink shadow-lg inset-ring inset-ring-border-strong backdrop:bg-black/40 expressive:animate-pop-in" aria-label="{{ $name }}" x-on:cancel="onCancel($event)" x-on:mousedown="onMousedown($event)" x-on:click="onMaskClick($event)">
        <div class="flex items-center gap-3 border-b border-border px-4">
            <svg class="size-5 shrink-0 text-ink-faint" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z" clip-rule="evenodd" /></svg>
            <input data-part="input" type="text" role="combobox" autocomplete="off" autocapitalize="off" spellcheck="false" class="h-12 w-full bg-transparent text-sm text-ink outline-0 placeholder:text-ink-faint" placeholder="{{ $hint }}" aria-label="{{ $name }}" aria-autocomplete="list" aria-expanded="true" aria-controls="{{ $uid }}-list" x-on:input="filter($event.target.value)" x-on:keydown="onKey($event)">
        </div>
        <div class="max-h-[60vh] overflow-y-auto p-2">
            <p data-part="empty" role="status" class="m-0 px-3 py-8 text-center text-sm text-ink-muted"@if ($list !== []) hidden @endif>{{ __('ispa-element::element.command_palette.empty') }}</p>
            <div id="{{ $uid }}-list" data-part="listbox" role="listbox" aria-label="{{ $name }}"@if ($list === []) hidden @endif>
@foreach ($groups as $group => $rows)
                <div data-part="group" data-group="{{ $group }}" role="{{ $group !== '' ? 'group' : 'presentation' }}" @if ($group !== '') aria-label="{{ $group }}" @endif>
@if ($group !== '')
                    <p class="m-0 px-3 pt-2 pb-1 text-xs font-semibold text-ink-muted" data-part="group-label" aria-hidden="true">{{ $group }}</p>
@endif
@foreach ($rows as $row)
                    <div id="{{ $uid }}-opt-{{ $row['_i'] }}" role="option" aria-selected="false" data-part="option" data-id="{{ $row['id'] ?? $row['_i'] }}" data-label="{{ $row['label'] }}" @if (! empty($row['keywords'])) data-keywords="{{ implode('|', array_map('strval', (array) $row['keywords'])) }}" @endif @if ($href = Support::safeHref($row['href'] ?? null)) data-href="{{ $href }}" @endif class="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm aria-selected:bg-surface-sunken" x-on:click="choose($el)" x-on:mousemove="hover($el)">
                        <span class="min-w-0 truncate">{{ $row['label'] }}</span>
@if (! empty($row['hint']))
                        <span class="shrink-0 text-xs text-ink-muted" data-part="hint">{{ $row['hint'] }}</span>
@endif
                    </div>
@endforeach
                </div>
@endforeach
            </div>
        </div>
    </dialog>
</div>
