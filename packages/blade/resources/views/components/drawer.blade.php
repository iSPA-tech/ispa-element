{{--
  What it does: Panel that slides in from an edge of the screen over the page, with a title, a body and an optional footer, on a native modal dialog element.
  How to use it: props id, open, opener, title, placement, width, height, footer, closable, maskClosable, keyboard, rootClassName; slots default, title, extra, footer.
  Footprint: fixed, min-width 378px wide on the left and right, at most the viewport width; the full height on the left and right, 378px on the top and bottom.
  `opener` is the id of the control that the focus goes to on close when the dialog was not opened by a press: after a reload with `open`.
  Vue twin: i-drawer. Closed it is a closed <dialog>: nothing shows without JavaScript; `open` renders it open. Open it
  from any element with `$dispatch('ispa-dialog-open', { id: 'the-id' })`, close it with `ispa-dialog-close`. The close
  button, Escape and the dark area raise `ispa-close` on the dialog (cancelable: `.prevent` keeps it open); without that
  they close it. `style` and `class` go to the dialog. Not supported: destroyOnClose, bodyStyle, headerStyle,
  maskStyle, contentWrapperStyle (the markup is server rendered; use classes).
--}}
@props([
    'id' => '',
    'open' => false,
    'opener' => '',
    'title' => '',
    'placement' => 'right',
    'width' => 378,
    'height' => 378,
    'footer' => '',
    'closable' => true,
    'maskClosable' => true,
    'keyboard' => true,
    'rootClassName' => '',
])
@php
    $id = $id ?: \IspaTech\Element\Blade\Support::id('drawer');
    $titleId = $id.'-title';
    // A `title`, `extra` or `footer` slot arrives in the same variable as the prop of that name.
    $hasTitle = filled((string) $title);
    $hasExtra = isset($extra) && filled((string) $extra);
    $hasFooter = filled((string) $footer);
    $hasHeader = $hasTitle || $hasExtra || $closable;
    // Literal class names so the Tailwind scanner finds them. An unknown placement is the right edge.
    $places = [
        'right' => 'ml-auto h-full animate-drawer-in [--drawer-x:100%] [--drawer-y:0px]',
        'left' => 'mr-auto h-full animate-drawer-in [--drawer-x:-100%] [--drawer-y:0px]',
        'top' => 'mb-auto w-full animate-drawer-in [--drawer-x:0px] [--drawer-y:-100%]',
        'bottom' => 'mt-auto w-full animate-drawer-in [--drawer-x:0px] [--drawer-y:100%]',
    ];
    $known = isset($places[$placement]);
    $placeClass = $places[$known ? $placement : 'right'];
    $length = fn ($size) => is_numeric($size) ? $size.'px' : (string) $size;
    $size = ($known && ! in_array($placement, ['left', 'right'], true)) ? 'height: '.$length($height) : 'width: '.$length($width);
    $config = json_encode(['event' => 'close', 'keyboard' => (bool) $keyboard, 'maskClosable' => (bool) $maskClosable] + (filled($opener) ? ['opener' => (string) $opener] : []), JSON_UNESCAPED_SLASHES);
@endphp
{{-- `cancel` is the browser's event for Escape: the dialog component prevents it and asks the page (see dialog.ts). --}}
<dialog
    {{ $attributes->class(['i-drawer fixed inset-0 m-0 size-full max-h-none max-w-none overflow-clip bg-black/45 p-0 text-ink transition-[background-color] duration-base ease-standard starting:open:bg-transparent', $rootClassName])->merge([
        'id' => $id,
        'x-data' => "ispaDialog({$config})",
        ...\IspaTech\Element\Blade\Support::beside($attributes, [
            'x-on:cancel' => 'onCancel($event)',
            'x-on:mousedown' => 'onMousedown($event)',
            'x-on:click' => 'onClick($event)',
            'x-on:ispa-dialog-open.window' => 'onRequest($event, true)',
            'x-on:ispa-dialog-close.window' => 'onRequest($event, false)',
        ])->getAttributes(),
    ]) }}
    data-part="root"
    @if ($hasTitle) aria-labelledby="{{ $titleId }}" @endif
    @if ($open) open @endif
>
    <div class="flex size-full" data-mask data-part="wrap">
        <div class="i-drawer__panel flex max-h-full max-w-full min-h-0 min-w-0 flex-col bg-surface text-sm leading-[1.5715] text-ink shadow-lg {{ $placeClass }}" style="{{ $size }}" data-part="panel">
            @if ($hasHeader)
                <div class="flex shrink-0 items-center border-b border-border px-6 py-4" data-part="header">
                    @if ($closable)
                        <button
                            type="button"
                            class="me-3 flex size-6 shrink-0 items-center justify-center rounded-sm text-ink-muted transition-colors duration-fast ease-standard hover:bg-surface-sunken hover:text-ink motion-reduce:transition-none"
                            aria-label="{{ __('ispa-element::element.drawer.close') }}"
                            data-part="close"
                            x-on:click="close($event)"
                        >
                            <svg class="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="{{ \IspaTech\Element\Blade\Support::CLOSE_ICON }}"></path></svg>
                        </button>
                    @endif
                    @if ($hasTitle)
                        <h2 id="{{ $titleId }}" class="m-0 min-w-0 flex-1 text-base leading-normal font-semibold wrap-break-word text-ink" data-part="title">{{ $title }}</h2>
                    @endif
                    @if ($hasExtra)
                        <div class="ms-auto shrink-0" data-part="extra">{{ $extra }}</div>
                    @endif
                </div>
            @endif
            <div class="min-h-0 flex-1 overflow-auto p-6 wrap-break-word" data-part="body">{{ $slot }}</div>
            @if ($hasFooter)
                <div class="shrink-0 border-t border-border px-4 py-2" data-part="footer">{{ $footer }}</div>
            @endif
        </div>
    </div>
</dialog>
