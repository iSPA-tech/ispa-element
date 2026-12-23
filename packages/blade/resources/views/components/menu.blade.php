{{--
  What it does: List of actions or choices, with the keyboard behavior of a menu. Inside a dropdown it sits in the dropdown panel.
  How to use it: props selectedKeys, selectable, mode; slots default (menu-item and menu-divider). Alpine (`ispaMenu`)
  moves the focus (ArrowUp, ArrowDown, Home, End, type-ahead, Enter and Space), dispatches `menu-click` and, in a standalone
  selectable menu, `menu-select` (detail: key, selectedKeys); `x-model` on the tag binds the chosen keys.
  Deviations from the Vue twin: the events are `menu-click` and `menu-select` (`click` and `select` are browser events);
  the dropdown look (padding, radius, shadow) is on the dropdown panel, not on the menu; inside a dropdown a click does not
  choose an item (Vue turns `selectable` off there unless the page wrote it, and a Blade view cannot see the parent or tell
  whether a default was written), `selected-keys` still marks items.
  Footprint: fluid, min-width the trigger of the dropdown it is in.
  Vue twin: i-menu.
--}}
@props([
    'selectedKeys' => [],
    'selectable' => true,
    'mode' => 'vertical',
])
@php
    $inline = $mode === 'inline';
    $entries = \IspaTech\Element\Blade\Menus::read((string) $slot);
    $selected = array_values(array_map('strval', is_array($selectedKeys) ? $selectedKeys : []));
    $config = json_encode(['selectable' => \IspaTech\Element\Blade\Menus::on($selectable), 'selectedKeys' => $selected]);
    // Literal class names, so the Tailwind scanner finds them. The inline mode is a data attribute of the menu (`group/menu`).
    $base = 'relative flex items-center gap-2 rounded px-3 py-[5px] text-sm leading-[22px] transition-colors duration-fast ease-standard select-none motion-reduce:transition-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus '
        .'group-data-[mode=inline]/menu:mx-1 group-data-[mode=inline]/menu:my-1 group-data-[mode=inline]/menu:h-10 group-data-[mode=inline]/menu:rounded-lg group-data-[mode=inline]/menu:px-4 group-data-[mode=inline]/menu:leading-10 '
        .'aria-[current=true]:bg-primary-soft aria-[current=true]:text-primary-ink';
@endphp
<ul {{ $attributes->class('i-menu group/menu m-0 list-none p-0 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus')->merge([
    'role' => 'menu',
    'aria-orientation' => 'vertical',
    'tabindex' => '0',
    'data-mode' => $inline ? 'inline' : 'vertical',
    'x-data' => "ispaMenu({$config})",
    'x-modelable' => 'selectedKeys',
]) }}>
    @foreach ($entries as $entry)
        @if (($entry['type'] ?? '') === 'divider')
            <li role="separator" class="my-1 h-px list-none bg-border"></li>
            @continue
        @endif
        @php
            $disabled = (bool) $entry['disabled'];
            $tone = $disabled
                ? 'cursor-not-allowed text-ink-faint'
                : ($entry['danger']
                    ? 'cursor-pointer text-danger-ink not-aria-[current=true]:hover:bg-danger-soft not-aria-[current=true]:focus:bg-danger-soft'
                    : 'cursor-pointer text-ink not-aria-[current=true]:hover:bg-surface-hover not-aria-[current=true]:focus:bg-surface-hover');
            $href = \IspaTech\Element\Blade\Support::safeHref($entry['href']);
            $link = $href !== null && ! $disabled;
            $current = in_array($entry['key'], $selected, true) && ! $disabled;
        @endphp
        @if ($link)
            <li role="none" class="list-none">
        @endif
        <{{ $link ? 'a' : 'li' }}
            role="menuitem"
            @if ($link) href="{{ $href }}" @endif
            data-key="{{ $entry['key'] }}"
            tabindex="-1"
            @if ($disabled) aria-disabled="true" @endif
            @if ($current) aria-current="true" @endif
            class="{{ $base }} {{ $tone }}"
        >
            @if (filled($entry['icon']))
                <span class="inline-flex size-4 shrink-0 items-center justify-center text-sm" data-part="icon">{!! $entry['icon'] !!}</span>
            @endif
            <span class="min-w-0 flex-1">{!! $entry['html'] !!}</span>
        </{{ $link ? 'a' : 'li' }}>
        @if ($link)
            </li>
        @endif
    @endforeach
</ul>
