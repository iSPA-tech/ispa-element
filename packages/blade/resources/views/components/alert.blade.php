{{--
  What it does: Inline message in a status colour, with an icon, an optional title and an optional dismiss button.
  How to use it: props modelValue, variant, title, dismissible, accent, message, description, showIcon, headingLevel (1 to 6, default 3); slots default, title, action. With `dismissible`,
  Alpine hides the alert (`ispaAlert`), dispatches `close`, and the state binds with `x-model` on the tag.
  Footprint: 40px high with a message only, 88px with a title and a description, no outer margin (the old admin alert).
  Vue twin: i-alert. With `modelValue` false the alert is not rendered.
--}}
@props([
    'modelValue' => true,
    'variant' => 'default',
    'title' => '',
    'dismissible' => false,
    'accent' => false,
    // The 0.x texts and switch: see the alert contract.
    'message' => '',
    'description' => '',
    'showIcon' => true,
    'headingLevel' => 3,
    // Deprecated 0.x names of `variant` and `dismissible`.
    'type' => null,
    'dismiss' => false,
])
@php
    // `accent` is the left border colour.
    $tones = [
        // The inset ring keeps a visible edge where the sunken surface equals the page background (dark theme).
        'default' => ['box' => 'bg-surface-sunken text-ink inset-ring inset-ring-border', 'accent' => 'border-border-strong'],
        'info' => ['box' => 'bg-info-soft text-info-ink', 'accent' => 'border-info'],
        'success' => ['box' => 'bg-success-soft text-success-ink', 'accent' => 'border-success'],
        'warning' => ['box' => 'bg-warning-soft text-warning-ink', 'accent' => 'border-warning'],
        'danger' => ['box' => 'bg-danger-soft text-danger-ink', 'accent' => 'border-danger'],
        // For a class of the page.
        'none' => ['box' => '', 'accent' => ''],
    ];
    // The new prop wins; the 0.x alias applies while `variant` is at its default. Unknown values render as default.
    $asked = $variant !== 'default' ? $variant : ($type ?? 'default');
    // `error` is the 0.x name of `danger`.
    $asked = $asked === 'error' ? 'danger' : $asked;
    $tone = isset($tones[$asked]) ? $asked : 'default';
    $level = in_array((int) $headingLevel, range(1, 6), true) ? (int) $headingLevel : 3;
    $canDismiss = $dismissible || $dismiss;
    // `$title` is the prop (text) or the `title` slot (markup); both print through the same echo.
    // With a description or slot content, `message` is the heading; alone it is the message, in normal weight.
    $hasBody = filled($description) || $slot->isNotEmpty();
    $heading = filled((string) $title) ? $title : ($hasBody ? $message : '');
    $hasTitle = filled((string) $heading);
    // Announced at once only when the person must act.
    $role = in_array($tone, ['danger', 'warning'], true) ? 'alert' : 'status';
    $behavior = $canDismiss ? ['x-data' => 'ispaAlert()', 'x-show' => 'visible', 'x-modelable' => 'visible'] : [];
@endphp
@if ($modelValue)
<div {{ $attributes->class(['i-alert rounded-md', $hasTitle ? 'py-[17px] px-[25px]' : 'py-[9px] px-[13px]', $tones[$tone]['box'], 'border-l-4 rounded-l-none '.$tones[$tone]['accent'] => $accent])->merge(['role' => $role] + $behavior) }}>
    <div @class(['flex', 'items-start' => $hasTitle, 'items-center' => ! $hasTitle])>
        @if ($showIcon)
            <svg @class(['shrink-0', 'size-6' => $hasTitle, 'size-4' => ! $hasTitle]) viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="{{ \IspaTech\Element\Blade\Support::STATUS_ICONS[$tone] ?? \IspaTech\Element\Blade\Support::STATUS_ICONS['default'] }}" /></svg>
        @endif
        <div @class(['min-w-0', 'ml-3' => $showIcon && $hasTitle, 'ml-2' => $showIcon && ! $hasTitle])>
            @if ($hasTitle)
                <h{{ $level }} class="m-0 p-0 text-base leading-6 font-medium" data-part="title">{{ $heading }}</h{{ $level }}>
            @endif
            <div @class(['text-sm leading-[22px]', 'mt-2' => $hasTitle]) data-part="message">@if ($slot->isNotEmpty()){{ $slot }}@else{{ filled($description) ? $description : ($hasTitle ? '' : $message) }}@endif</div>
        </div>
        @isset($action)
            <div class="ml-auto shrink-0 pl-3" data-part="action">{{ $action }}</div>
        @endisset
        @if ($canDismiss)
            <div @class(['pl-3', 'ml-auto' => ! isset($action)])>
                <div class="-mx-1.5 -my-1.5">
                    <button type="button" class="inline-flex cursor-pointer rounded-md p-1.5 hover:bg-current/10" aria-label="{{ __('ispa-element::element.alert.dismiss') }}" x-on:click="close()">
                        <svg class="size-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="{{ \IspaTech\Element\Blade\Support::CLOSE_ICON }}" /></svg>
                    </button>
                </div>
            </div>
        @endif
    </div>
</div>
@endif
