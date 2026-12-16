{{--
  What it does: Round buttons fixed to a corner of the screen for contact actions such as a call, a chat or an email, alone or behind one button that opens them.
  How to use it: props items, position, group, label; slots none; events ispa-float-button-select (detail { index }, raised on the root for an item without `href`). Put it once in the layout. Each item is `['label' => ..., 'href' => ..., 'icon' => ..., 'path' => ..., 'tone' => ...]`; `path` is a raw 24px icon path and wins over `icon`; an `href` that starts with `javascript:` is dropped. Without JavaScript every button is shown and the main button of a group stays hidden.
  Footprint: fixed, min-width 48px, height 48px for each button, and 12px between them.
  Vue twin: i-float-button.
--}}
@props([
    'items' => [],
    'position' => 'end',
    'group' => false,
    'label' => '',
])
@php
    $id = \IspaTech\Element\Blade\Support::id('float-button');
    $tones = [
        'primary' => 'bg-primary text-on-primary hover:bg-primary-hover',
        'neutral' => 'bg-surface text-ink inset-ring inset-ring-border-strong hover:bg-surface-hover',
        'success' => 'bg-success text-on-primary hover:opacity-90',
    ];
    $list = [];
    foreach ((array) $items as $item) {
        if (! is_array($item)) {
            continue;
        }
        $href = isset($item['href']) && is_string($item['href']) && $item['href'] !== '' && ! preg_match('/^\s*javascript:/i', $item['href']) ? $item['href'] : null;
        $list[] = [
            'label' => (string) ($item['label'] ?? ''),
            'href' => $href,
            'icon' => (string) ($item['icon'] ?? 'reload-alert'),
            'path' => isset($item['path']) && is_string($item['path']) && $item['path'] !== '' ? $item['path'] : null,
            'tone' => $tones[$item['tone'] ?? 'neutral'] ?? $tones['neutral'],
        ];
    }
    $side = $position === 'start' ? 'start' : 'end';
    $grouped = filter_var($group, FILTER_VALIDATE_BOOLEAN);
    $name = $label !== '' ? $label : __('ispa-element::element.float_button.label');
    $config = \Illuminate\Support\Js::from(['group' => $grouped, 'position' => $side]);
    $button = 'group/item relative grid size-12 place-items-center rounded-full shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
@endphp
<div {{ $attributes->class(['i-float-button group/float fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 flex flex-col-reverse items-center gap-3', $side === 'start' ? 'start-4' : 'end-4']) }} data-state="closed" x-data="ispaFloatButton({{ $config }})" x-bind:data-state="open ? 'open' : 'closed'" x-on:keydown="onKeydown($event)">
@if ($grouped)
    <button type="button" class="{{ $button }} {{ $tones['primary'] }}" aria-label="{{ $name }}" aria-expanded="false" aria-controls="{{ $id }}" data-part="trigger" hidden x-bind:hidden="false" x-bind:aria-label="open ? @js(__('ispa-element::element.float_button.close')) : @js($name)" x-bind:aria-expanded="open" x-on:click="toggle()">
        <svg class="size-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" x-bind:hidden="open"><path d="M20 2H4a2 2 0 00-2 2v18l4-4h14a2 2 0 002-2V4a2 2 0 00-2-2zM6 9h12v2H6V9zm8 5H6v-2h8v2zm4-6H6V6h12v2z" /></svg>
        <svg class="size-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" hidden x-bind:hidden="! open"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12 19 6.41z" /></svg>
    </button>
@endif
    <ul id="{{ $id }}" class="flex flex-col-reverse items-center gap-3" data-part="list" x-bind:inert="hidden ? '' : null">
@foreach ($list as $index => $item)
        <li class="transition-[opacity,translate] duration-150 ease-standard group-data-[state=open]/float:[transition-delay:calc(var(--i)*30ms)] data-[hidden=true]:pointer-events-none data-[hidden=true]:translate-y-2 data-[hidden=true]:opacity-0" style="--i: {{ $index }}" data-hidden="false" x-bind:data-hidden="hidden">
@if ($item['href'] !== null)
            <a class="{{ $button }} {{ $item['tone'] }}" href="{{ $item['href'] }}" aria-label="{{ $item['label'] }}" title="{{ $item['label'] }}" data-part="item" x-on:click="choose({{ $index }}, true)"><x-ispa::icon :icon="$item['icon']" :path="$item['path']" :size="24" /></a>
@else
            <button type="button" class="{{ $button }} {{ $item['tone'] }}" aria-label="{{ $item['label'] }}" title="{{ $item['label'] }}" data-part="item" x-on:click="choose({{ $index }}, false)"><x-ispa::icon :icon="$item['icon']" :path="$item['path']" :size="24" /></button>
@endif
        </li>
@endforeach
    </ul>
</div>
