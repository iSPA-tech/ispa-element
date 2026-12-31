{{--
  What it does: A block of code with a copy button, or several blocks as tabs (npm, pnpm, yarn) that keep the height of the tallest, so nothing below moves when the tab changes.
  How to use it: props code, items, language, group, copy, wrap; slots `<x-slot:panel-0>`, `<x-slot:panel-1>` and so on (a panel's own markup, for example highlighted code); events none. `items` is a list of `['label' => ..., 'code' => ...]`. Alpine (`ispaCodeBlock`) switches the tabs, restores the stored tab of the group and follows the other blocks of the group.
  Footprint: fluid, height header 40px (none without tabs, language or copy button), then the tallest panel plus 16px above and below; the same for every tab.
  Vue twin: i-code-block.
--}}
@props([
    'code' => '',
    'items' => [],
    'language' => '',
    'group' => '',
    'copy' => true,
    'wrap' => false,
])
@php
    $list = collect((array) $items)->map(fn ($item) => ['label' => (string) ($item['label'] ?? ''), 'code' => (string) ($item['code'] ?? '')])->values()->all();
    $tabbed = $list !== [];
    $panels = $tabbed ? $list : [['label' => '', 'code' => (string) $code]];
    $uid = \IspaTech\Element\Blade\Support::id('code-block');
    $target = '#'.$uid.' [data-part="panel"]:not([aria-hidden="true"]) [data-copy]';
    $header = $tabbed || $language !== '' || $copy;
    $config = \IspaTech\Element\Blade\Js::from(['group' => (string) $group, 'labels' => array_column($list, 'label')]);
    $tab = 'relative inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap border-0 bg-transparent px-3 py-2.5 text-ink-muted transition-colors duration-fast ease-standard after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-transparent hover:text-ink aria-selected:text-primary-ink aria-selected:after:bg-primary motion-reduce:transition-none';
@endphp
<div {{ $attributes->class('i-code-block overflow-hidden rounded-lg border border-border bg-surface-sunken text-sm')->merge($tabbed ? ['x-data' => "ispaCodeBlock({$config})"] : [])->merge(['id' => $uid]) }}>
    @if ($header)
        <div class="flex items-center gap-2 border-b border-border px-2" data-part="header">
            @if ($tabbed)
                <div role="tablist" aria-orientation="horizontal" aria-label="{{ $language ?: __('ispa-element::element.code_block.label') }}" class="flex min-w-0 flex-1 overflow-x-auto" data-part="tablist">
                    @foreach ($panels as $index => $panel)
                        <button
                            type="button"
                            role="tab"
                            id="{{ $uid }}-{{ $index }}-tab"
                            class="{{ $tab }}"
                            aria-selected="{{ $index === 0 ? 'true' : 'false' }}"
                            aria-controls="{{ $uid }}-{{ $index }}-panel"
                            tabindex="{{ $index === 0 ? 0 : -1 }}"
                            data-part="tab"
                            x-bind:aria-selected="index === {{ $index }} ? 'true' : 'false'"
                            x-bind:tabindex="index === {{ $index }} ? 0 : -1"
                            x-on:click="choose({{ $index }})"
                            x-on:keydown="key($event, {{ $index }})"
                        >{{ $panel['label'] }}</button>
                    @endforeach
                </div>
            @elseif ($language !== '')
                <span class="min-w-0 flex-1 truncate px-1 py-2.5 text-xs font-medium text-ink-muted" data-part="language">{{ $language }}</span>
            @else
                <span class="flex-1"></span>
            @endif
            @if ($copy)
                {{-- The shown panel is the one that is not aria-hidden; the button reads its text when it is pressed. --}}
                <x-ispa::copy-button variant="ghost" size="xs" class="shrink-0" :target="$target" />
            @endif
        </div>
    @endif
    <div class="grid" data-part="panels">
        @foreach ($panels as $index => $panel)
            @php($custom = $__data['panel'.$index] ?? null)
            <div
                @if ($tabbed)
                    role="tabpanel"
                    id="{{ $uid }}-{{ $index }}-panel"
                    aria-labelledby="{{ $uid }}-{{ $index }}-tab"
                    @if ($index !== 0) aria-hidden="true" inert @endif
                    x-bind:aria-hidden="index === {{ $index }} ? 'false' : 'true'"
                    x-bind:class="{ invisible: index !== {{ $index }} }"
                    x-bind:inert="index !== {{ $index }}"
                @endif
                @class(['min-w-0 [grid-area:1/1]', 'invisible' => $tabbed && $index !== 0])
                data-part="panel"
            ><pre class="m-0 p-4 font-mono text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus {{ $wrap ? 'whitespace-pre-wrap break-words' : 'overflow-x-auto whitespace-pre' }}" tabindex="0"><code data-part="code" @if (! $custom || $custom->isEmpty()) data-copy @endif>@if ($custom && ! $custom->isEmpty()){{ $custom }}@else{{ $panel['code'] }}@endif</code></pre>@if ($custom && ! $custom->isEmpty())<span hidden data-copy>{{ $panel['code'] }}</span>@endif</div>
        @endforeach
    </div>
</div>
