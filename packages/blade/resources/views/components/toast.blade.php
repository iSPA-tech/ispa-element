{{--
  What it does: Host for short messages that stack in a corner and leave by themselves. Put one on the page (in the layout).
  How to use it: props none; slots none. Raise a message with `$ispaToast.success('Saved')` in an Alpine
  expression, or `toast.success('Saved')` from `@ispa-tech/element-alpine` in a script. An option
  `action: { label, event }` adds a text button that dispatches `event` on `window` (Blade cannot pass functions).
  Vue twin: i-toast. Layout: bottom right from 640px, full width along the bottom on a phone; only the messages
  take pointer events. While a modal dialog is open the script moves the host into it and back. Without Alpine the host is empty and takes no space.
--}}
<div {{ $attributes->class('i-toast pointer-events-none fixed inset-x-0 top-auto bottom-0 z-2000 m-0 h-auto w-auto border-0 bg-transparent overflow-visible p-4 sm:left-auto sm:w-104 sm:max-w-full')->merge(['x-data' => 'ispaToast()', ...\IspaTech\Element\Blade\Support::beside($attributes, ['x-on:focusin' => 'onFocusIn($event)'])->getAttributes()]) }}>
    {{-- The two live regions exist before any message, which is what makes a screen reader announce reliably. --}}
    <div class="sr-only" role="status" aria-live="polite" aria-atomic="true" data-part="announcer" x-text="polite"></div>
    <div class="sr-only" role="alert" aria-live="assertive" aria-atomic="true" data-part="announcer" x-text="assertive"></div>
    {{-- A landmark while there is a message, so that its buttons are found from anywhere in the page. --}}
    <div class="flex flex-col gap-2" data-label="{{ __('ispa-element::element.toast.label') }}" :role="list.length ? 'region' : null" :aria-label="list.length ? $el.dataset.label : null">
        <template x-for="item in list" :key="item.id">
            <div
                class="pointer-events-auto flex translate-x-(--dx) touch-pan-y animate-slide-in items-start gap-3 rounded-lg bg-surface p-3 text-sm text-ink shadow-lg inset-ring inset-ring-border expressive:[animation-duration:280ms] depth:bg-glass depth:backdrop-blur-md depth:inset-ring-glass-line depth:shadow-lift"
                :data-id="item.id"
                :data-variant="item.variant"
                data-part="toast"
                x-on:pointerenter="$event.pointerType === 'touch' || pause(item.id)"
                x-on:pointerleave="$event.pointerType === 'touch' || resume(item.id)"
                x-on:focusin="pause(item.id, 'focus')"
                x-on:focusout="resume(item.id, 'focus')"
                x-on:keydown.escape.prevent="dismiss(item.id)"
                x-on:pointerdown="onPointerDown($event)"
                x-on:pointermove="onPointerMove($event)"
                x-on:pointerup="onPointerEnd($event, item.id)"
                x-on:pointercancel="onPointerEnd($event, item.id)"
            >
                {{-- motion-reduce: an endless spin never settles under the tokens clamp; the ring stands still there. --}}
                <template x-if="item.variant === 'loading'">
                    <span class="m-0.5 size-4 shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent text-ink-muted motion-reduce:animate-none" aria-hidden="true" data-part="icon"></span>
                </template>
                <template x-if="item.variant !== 'loading'">
                    <svg
                        class="size-5 shrink-0"
                        :class="{ 'text-info-mark': item.variant === 'info', 'text-success-mark': item.variant === 'success', 'text-warning-mark': item.variant === 'warning', 'text-danger-mark': item.variant === 'danger' }"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        aria-hidden="true"
                        data-part="icon"
                    ><path fill-rule="evenodd" clip-rule="evenodd" :d="icon(item.variant)"></path></svg>
                </template>
                <div class="min-w-0 flex-1 wrap-break-word" data-part="content" x-text="item.content"></div>
                <template x-if="item.action">
                    <button
                        type="button"
                        class="-my-1 inline-flex max-w-1/2 shrink-0 cursor-pointer rounded-md px-2 py-1 text-left font-medium text-primary-ink hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                        data-part="action"
                        x-text="item.action.label"
                        x-on:click="act(item)"
                    ></button>
                </template>
                <button
                    type="button"
                    class="-m-1 inline-flex shrink-0 cursor-pointer rounded-md p-1 text-ink-muted hover:bg-surface-hover hover:text-ink"
                    aria-label="{{ __('ispa-element::element.toast.dismiss') }}"
                    data-part="dismiss"
                    x-on:click="dismiss(item.id)"
                >
                    <svg class="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="{{ \IspaTech\Element\Blade\Support::CLOSE_ICON }}"></path></svg>
                </button>
            </div>
        </template>
    </div>
</div>
