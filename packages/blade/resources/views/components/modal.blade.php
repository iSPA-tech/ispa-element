{{--
  What it does: Dialog over the page with a title, a body and OK and Cancel buttons, on a native modal dialog element.
  How to use it: props id, open, opener, title, width, footer, okText, cancelText, okType, okButtonProps, okForm, confirmLoading, maskClosable, centered, fullscreen, closable, keyboard, wrapClassName; slots default, title, footer.
  Footprint: fixed, min-width 520px by default, at most the viewport width minus 32px, height the content; 100px from the top, or centered.
  `opener` is the id of the control that the focus goes to on close when the dialog was not opened by a press: after a reload with `open`.
  Vue twin: i-modal. A closed modal is a closed <dialog>: nothing shows without JavaScript. `open` renders it open (the
  page's no-JS state: put a form in the body and give `ok-form` its id so OK submits it). Open it from any element with
  `$dispatch('ispa-dialog-open', { id: 'the-id' })`, close it with `ispa-dialog-close`. OK, Cancel, the close button, Escape
  and the dark area raise `ispa-ok` or `ispa-cancel` on the dialog (cancelable: `.prevent` keeps it open); without that
  they close it. A listener of `ispa-ok` can call `$event.detail.wait(promise)`: OK is busy and the dialog cannot be closed by the
  person until the promise settles; it closes (or the form of `ok-form` is sent) when the promise fulfils and stays open when it
  rejects. `confirm-loading` renders that same busy state. `footer` is true (Cancel and OK), a string, or false (none; `null` counts as left out in Blade); the footer slot replaces the buttons.
  `style` and `class` go to the dialog, not the panel. Not supported: destroyOnClose, bodyStyle (the body is server
  rendered; use classes).
--}}
@props([
    'id' => '',
    'open' => false,
    'opener' => '',
    'title' => '',
    'width' => 520,
    'footer' => true,
    'okText' => '',
    'cancelText' => '',
    'okType' => 'primary',
    'okButtonProps' => [],
    'okForm' => '',
    'confirmLoading' => false,
    'maskClosable' => true,
    'centered' => false,
    'fullscreen' => false,
    'closable' => true,
    'keyboard' => true,
    'wrapClassName' => '',
])
@php
    $id = $id ?: \IspaTech\Element\Blade\Support::id('modal');
    $titleId = $id.'-title';
    // A `title` or `footer` slot arrives in the same variable as the prop of that name.
    $hasTitle = filled((string) $title);
    $slotFooter = $footer instanceof \Illuminate\View\ComponentSlot && $footer->isNotEmpty();
    $textFooter = is_string($footer) && $footer !== '';
    $showFooter = $footer !== false && ($footer !== '' || ! is_string($footer));
    $danger = $okType === 'danger' || ($okButtonProps['danger'] ?? false) === true;
    $okVariant = $okType === 'primary' ? 'primary' : 'default';
    // A number (or digits) is pixels, a percentage is of the viewport, any other string is a CSS length.
    $length = is_numeric($width) ? $width.'px' : (string) $width;
    $length = preg_replace('/^(\d+(?:\.\d+)?)%$/', '$1vw', $length);
    $layout = $fullscreen ? 'h-full items-stretch' : ($centered ? 'items-center px-4 py-6' : 'items-start px-4 pt-[100px] pb-6');
    $config = json_encode(['event' => 'cancel', 'keyboard' => (bool) $keyboard, 'maskClosable' => (bool) $maskClosable] + (filled($opener) ? ['opener' => (string) $opener] : []), JSON_UNESCAPED_SLASHES);
    // Rendered as loading, it stays so; otherwise the script says when.
    $busy = $confirmLoading ? 'true' : 'waiting';
@endphp
{{-- `cancel` is the browser's event for Escape: the dialog component prevents it and asks the page (see dialog.ts). --}}
<dialog
    {{ $attributes->class(['i-modal fixed inset-0 m-0 size-full max-h-none max-w-none overflow-hidden bg-black/45 p-0 text-ink open:animate-fade-in expressive:open:[animation-duration:200ms]', $wrapClassName])->merge([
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
    <div class="h-full overflow-y-auto" data-mask data-part="wrap">
        <div class="flex min-h-full justify-center {{ $layout }}" data-mask data-part="layout">
            <div
                class="i-modal__panel relative min-w-0 bg-surface px-6 py-5 text-sm leading-[1.5715] text-ink shadow-lg forced-colors:border forced-colors:border-[CanvasText] expressive:animate-pop-in expressive:[animation-duration:220ms] {{ $fullscreen ? 'flex h-full w-screen max-w-none flex-col rounded-none' : 'max-w-[calc(100vw-32px)] rounded-lg' }}"
                @unless ($fullscreen) style="width: {{ $length }}" @endunless
                data-part="panel"
            >
                @if ($hasTitle)
                    <div class="mb-2 shrink-0" data-part="header">
                        <h2 id="{{ $titleId }}" class="m-0 text-base leading-normal font-semibold wrap-break-word text-ink" data-part="title">{{ $title }}</h2>
                    </div>
                @endif
                <div class="wrap-break-word {{ $fullscreen ? 'min-h-0 flex-1 overflow-y-scroll' : '' }}" data-part="body">{{ $slot }}</div>
                @if ($showFooter)
                    <div class="mt-3 flex shrink-0 justify-end gap-2" data-part="footer">
                        @if ($slotFooter)
                            {{ $footer }}
                        @elseif ($textFooter)
                            {{ $footer }}
                        @else
                            <x-ispa::button size="base" :disabled="(bool) $confirmLoading" data-part="cancel" x-bind:disabled="{{ $busy }}" x-bind:class="waiting && 'pointer-events-none select-none opacity-40 cursor-not-allowed! forced-colors:opacity-100 forced-colors:border-[GrayText] forced-colors:text-[GrayText]'" x-on:click="cancel($event)">{{ $cancelText ?: __('ispa-element::element.modal.cancel') }}</x-ispa::button>
                            <x-ispa::button
                                size="base"
                                :variant="$okVariant"
                                :danger="$danger"
                                :loading="$confirmLoading"
                                :disabled="($okButtonProps['disabled'] ?? false) === true"
                                :native-type="$okForm ? 'submit' : 'button'"
                                :form="$okForm ?: null"
                                data-part="ok"
                                x-bind:class="waiting && 'select-none opacity-40 cursor-not-allowed!'"
                                x-on:click="ok($event)"
                            >@unless ($confirmLoading)<span class="i-button__icon h-3 w-3 rounded-full border-2 border-current border-r-transparent animate-spin motion-reduce:animate-none forced-colors:border-r-[ButtonFace]" aria-hidden="true" data-part="spinner" hidden x-bind:hidden="!waiting"></span>@endunless{{ $okText ?: __('ispa-element::element.modal.ok') }}</x-ispa::button>
                        @endif
                    </div>
                @endif
                {{-- Last in the DOM, so the browser's first focus goes to the first control of the body. --}}
                @if ($closable)
                    <button
                        type="button"
                        class="absolute end-[17px] top-[17px] flex size-[22px] items-center justify-center rounded-sm text-ink-muted transition-colors duration-fast ease-standard hover:bg-surface-sunken hover:text-ink motion-reduce:transition-none"
                        aria-label="{{ __('ispa-element::element.modal.close') }}"
                        data-part="close"
                        @if ($confirmLoading) disabled @endif
                        x-bind:disabled="{{ $busy }}"
                        x-on:click="cancel($event)"
                    >
                        <svg class="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="{{ \IspaTech\Element\Blade\Support::CLOSE_ICON }}"></path></svg>
                    </button>
                @endif
            </div>
        </div>
    </div>
</dialog>
