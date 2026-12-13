{{--
  What it does: Inline message in a status colour, with an icon, an optional title and an optional dismiss button.
  How to use it: props modelValue, variant, title, dismissible, accent; slots default, title. With `dismissible`,
  Alpine hides the alert (`ispaAlert`), dispatches `close`, and the state binds with `x-model` on the tag.
  Vue twin: i-alert. With `modelValue` false the alert is not rendered.
--}}
@props([
    'modelValue' => true,
    'variant' => 'default',
    'title' => '',
    'dismissible' => false,
    'accent' => false,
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
    ];
    // The new prop wins; the 0.x alias applies while `variant` is at its default. Unknown values render as default.
    $asked = $variant !== 'default' ? $variant : ($type ?? 'default');
    $tone = isset($tones[$asked]) ? $asked : 'default';
    $canDismiss = $dismissible || $dismiss;
    // `$title` is the prop (text) or the `title` slot (markup); both print through the same echo.
    $hasTitle = filled((string) $title);
    // Announced at once only when the person must act.
    $role = in_array($tone, ['danger', 'warning'], true) ? 'alert' : 'status';
    $behavior = $canDismiss ? ['x-data' => 'ispaAlert()', 'x-show' => 'visible', 'x-modelable' => 'visible'] : [];
@endphp
@if ($modelValue)
<div {{ $attributes->class(['i-alert rounded-md p-4 mb-2', $tones[$tone]['box'], 'border-l-4 rounded-l-none '.$tones[$tone]['accent'] => $accent])->merge(['role' => $role] + $behavior) }}>
    <div class="flex">
        <svg class="size-5 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="{{ \IspaTech\Element\Blade\Support::STATUS_ICONS[$tone] }}" /></svg>
        <div class="ml-3 min-w-0">
            @if ($hasTitle)
                <h3 class="m-0 p-0 text-sm font-medium" data-part="title">{{ $title }}</h3>
            @endif
            <div @class(['text-sm', 'mt-2' => $hasTitle]) data-part="message">{{ $slot }}</div>
        </div>
        @if ($canDismiss)
            <div class="ml-auto pl-3">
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
