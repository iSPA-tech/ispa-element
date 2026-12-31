{{--
  What it does: Small confirmation that opens beside the element that was clicked, with OK and Cancel.
  How to use it: props title, description, okText, cancelText, okType, okButtonProps, disabled, placement, open; slots default
  (the trigger), title, description. Alpine (`ispaPopconfirm`) opens it on a click on the trigger with the focus on OK (on Cancel when it is destructive);
  Tab stays between Cancel and OK; Escape, a press outside and Cancel close it with the focus back on the trigger.
  Events on the tag: `confirm` (detail.wait(promise) keeps OK busy until the promise settles; cancel the event to stop
  the form submit below) and `cancel` (Cancel only; Escape and a press outside answer nothing). They do not bubble.
  Inside a form: wrap the submit button (`<x-ispa::button native-type="submit">`). Its click opens the question instead of
  sending the form, and OK then submits the form with `requestSubmit(trigger)`, so the button's name and value travel with
  it. Cancel and Escape send nothing. Without Alpine the button submits at once (the panel stays hidden).
  Where the panel lives: in the component, never in the body, so it also works inside a modal `<dialog>` (see dropdown).
  Strings: ispa-element::element.popconfirm.ok and .cancel.
  Deviation from the Vue twin: the root is an `inline-flex` element around the trigger and the panel (attributes land on it);
  `okButtonProps` takes `danger` and `disabled` only, as in Vue.
  Footprint: fixed, min-width the content, at most 320px.
  Vue twin: i-popconfirm.
--}}
@props([
    'title' => '',
    'description' => '',
    'okText' => '',
    'cancelText' => '',
    'okType' => 'primary',
    'okButtonProps' => null,
    'disabled' => false,
    'placement' => 'top',
    'open' => null,
])
@php
    $id = \IspaTech\Element\Blade\Support::id('popconfirm');
    $shown = $open === true;
    $buttonProps = is_array($okButtonProps) ? $okButtonProps : [];
    $danger = $okType === 'danger' || ($buttonProps['danger'] ?? false) === true;
    $hasDescription = filled((string) $description);
    $config = json_encode(['open' => $shown, 'placement' => (string) $placement, 'disabled' => \IspaTech\Element\Blade\Menus::on($disabled), 'danger' => $danger]);
@endphp
<div {{ $attributes->class('i-popconfirm inline-flex')->merge(['x-data' => "ispaPopconfirm({$config})", 'x-modelable' => 'open']) }}>
    <span class="contents" data-part="trigger">{{ $slot }}</span>
    <div
        id="{{ $id }}"
        role="dialog"
        tabindex="-1"
        aria-labelledby="{{ $id }}-title"
        @if ($hasDescription) aria-describedby="{{ $id }}-description" @endif
        class="fixed top-0 left-0 z-2100 w-max max-w-xs animate-fade-in rounded-lg bg-surface p-3 text-sm text-ink shadow-lg inset-ring inset-ring-border outline-none expressive:animate-pop-in expressive:[animation-duration:160ms] expressive:data-[placement^=top]:origin-bottom expressive:data-[placement^=bottom]:origin-top expressive:data-[placement^=left]:origin-right expressive:data-[placement^=right]:origin-left depth:bg-glass depth:backdrop-blur-md depth:inset-ring-glass-line depth:shadow-lift"
        data-part="panel"
        @if (! $shown) hidden @endif
    >
        <div class="flex items-start gap-2">
            <svg class="mt-0.5 size-4 shrink-0 {{ $danger ? 'text-danger-mark' : 'text-warning-mark' }}" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" data-part="icon">
                <path fill-rule="evenodd" clip-rule="evenodd" d="{{ \IspaTech\Element\Blade\Support::STATUS_ICONS['warning'] }}"></path>
            </svg>
            <div class="min-w-0 flex-1 wrap-break-word">
                <div id="{{ $id }}-title" class="font-medium" data-part="title">{{ $title }}</div>
                @if ($hasDescription)
                    <div id="{{ $id }}-description" class="mt-1 text-ink-muted" data-part="description">{{ $description }}</div>
                @endif
            </div>
        </div>
        <div class="mt-3 flex justify-end gap-2" data-part="actions">
            <x-ispa::button size="xs" data-part="cancel">{{ filled($cancelText) ? $cancelText : __('ispa-element::element.popconfirm.cancel') }}</x-ispa::button>
            <x-ispa::button size="xs" :variant="$danger ? 'danger' : 'primary'" :disabled="($buttonProps['disabled'] ?? false) === true" data-part="ok">{{ filled($okText) ? $okText : __('ispa-element::element.popconfirm.ok') }}</x-ispa::button>
        </div>
    </div>
</div>
