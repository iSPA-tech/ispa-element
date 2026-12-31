{{--
  What it does: Action button that also renders as a link, with colour variants, five sizes and a loading state.
  How to use it: props variant, shape, size, loading, disabled, block, as, to, href, nativeType, ariaLabel, title, danger, ghost, icon, glow, done, doneFor; slots icon, left, default, right.
  `done` marks the action as finished: a check icon takes the icon's place, `data-state="done"` and the success tone of the variant. Passing `done` (even `:done="false"`) or `done-for` gives the button a slot for the icon, which grows from nothing to 16px when there is a spinner or a check to show (with an icon of the page it is always 16px, so the width does not change), and the script `ispaButtonDone`: `x-on:click="show()"` on the button turns it done (and, with `done-for` milliseconds, back), `clear()` turns it off; each change raises `ispa-button-done` with `{ done }`.
  Vue twin: i-button. There is no router here: `to` (a string) and `href` both make a plain link. The `icon` prop is an Htmlable (`new HtmlString('<svg ...>')`); a plain string is printed as text. The `icon` slot overrides it.
--}}
@props([
    'variant' => 'default',
    'shape' => 'default',
    'size' => 'base',
    'loading' => false,
    'disabled' => false,
    'block' => false,
    'as' => 'button',
    'to' => null,
    'href' => '',
    'nativeType' => 'button',
    'ariaLabel' => '',
    'title' => '',
    'danger' => false,
    'ghost' => false,
    'icon' => null,
    'glow' => false,
    'done' => null,
    'doneFor' => 0,
])
@php
    // Inactive when disabled or while loading. Only `disabled` sets the native attribute: a loading button stays focusable, and
    // the plugin of the package stops its clicks and submits.
    $isDisabled = $disabled || $loading;
    $url = $href ?: (is_string($to) ? $to : '');
    // A link when asked for one, and whenever there is a target: a button cannot carry an href.
    $isButton = ! in_array($as, ['a', 'router-link'], true) && $url === '';
    $tag = $isButton ? 'button' : 'a';

    // Class strings below are the Vue component's, unchanged.
    $sizes = [
        'xs' => 'px-2 py-1 text-xs',
        'sm' => 'px-2.5 py-1.5 text-xs',
        // 32px, the height of a base input. The others get their height from the padding.
        'base' => 'h-8 px-3 text-sm',
        'md' => 'px-3 py-2 text-sm',
        'lg' => 'px-3.5 py-2.5 text-sm',
    ];
    $shapes = ['flat' => 'rounded-none', 'default' => 'rounded-md', 'circle' => 'rounded-full'];
    // A circle without a label is as wide as it is high; with a label it is a pill. An icon is lower than a line of text, so the height is given.
    $circles = ['xs' => 'size-6 text-xs', 'sm' => 'size-7 text-xs', 'base' => 'size-8 text-sm', 'md' => 'size-9 text-sm', 'lg' => 'size-10 text-sm'];
    $iconOnly = $shape === 'circle' && ! $block && trim(($left ?? '').$slot.($right ?? '')) === '';
    // Brand and neutral variants need no dark: classes, because the tokens swap in dark mode.
    $enabled = [
        'primary' => 'bg-primary text-on-primary hover:bg-primary-hover inset-ring-transparent',
        'ghost' => 'bg-transparent text-ink-muted hover:bg-surface-sunken hover:text-ink inset-ring-transparent',
        'neutral' => 'bg-surface text-ink inset-ring-border-strong hover:bg-surface-hover',
        // The 0.x styles: text in the brand colour, and a neutral button with a dashed edge (an outline, so
        // it adds nothing to the height).
        'link' => 'bg-transparent text-primary-ink underline-offset-4 hover:underline inset-ring-transparent',
        // The text button: the full text colour, no edge, a soft fill on hover.
        'text' => 'bg-transparent text-ink hover:bg-surface-sunken inset-ring-transparent',
        'dashed' => 'bg-surface text-ink inset-ring-transparent outline-1 -outline-offset-1 outline-dashed outline-border-strong hover:text-primary-ink hover:outline-primary',
        'tone-success' => 'bg-success-soft text-success-ink inset-ring-transparent hover:opacity-90',
        'tone-warning' => 'bg-warning-soft text-warning-ink inset-ring-transparent hover:opacity-90',
        'tone-danger' => 'bg-danger-soft text-danger-ink inset-ring-transparent hover:opacity-90',
        'tone-info' => 'bg-info-soft text-info-ink inset-ring-transparent hover:opacity-90',
        'gray' => 'bg-gray-50 text-gray-600 inset-ring-gray-500/10 hover:bg-gray-100 dark:bg-gray-400/10 dark:text-gray-400 dark:inset-ring-gray-400/20 dark:hover:bg-gray-400/20',
        'red' => 'bg-red-50 text-red-700 inset-ring-red-600/10 hover:bg-red-100 dark:bg-red-400/10 dark:text-red-400 dark:inset-ring-red-400/20 dark:hover:bg-red-400/20',
        'yellow' => 'bg-yellow-50 text-yellow-800 inset-ring-yellow-600/20 hover:bg-yellow-100 dark:bg-yellow-400/10 dark:text-yellow-500 dark:inset-ring-yellow-400/20 dark:hover:bg-yellow-400/20',
        'green' => 'bg-green-50 text-green-700 inset-ring-green-600/20 hover:bg-green-100 dark:bg-green-400/10 dark:text-green-400 dark:inset-ring-green-400/20 dark:hover:bg-green-400/20',
        'blue' => 'bg-blue-50 text-blue-700 inset-ring-blue-700/10 hover:bg-blue-100 dark:bg-blue-400/10 dark:text-blue-400 dark:inset-ring-blue-400/30 dark:hover:bg-blue-400/20',
        'indigo' => 'bg-indigo-50 text-indigo-700 inset-ring-indigo-700/10 hover:bg-indigo-100 dark:bg-indigo-400/10 dark:text-indigo-400 dark:inset-ring-indigo-400/30 dark:hover:bg-indigo-400/20',
        'purple' => 'bg-purple-50 text-purple-700 inset-ring-purple-700/10 hover:bg-purple-100 dark:bg-purple-400/10 dark:text-purple-400 dark:inset-ring-purple-400/30 dark:hover:bg-purple-400/20',
        'pink' => 'bg-pink-50 text-pink-700 inset-ring-pink-700/10 hover:bg-pink-100 dark:bg-pink-400/10 dark:text-pink-400 dark:inset-ring-pink-400/20 dark:hover:bg-pink-400/20',
        'solid-green' => 'bg-green-500 text-white hover:bg-green-600 inset-ring-transparent',
        'solid-cyan' => 'bg-cyan-500 text-white hover:bg-cyan-600 inset-ring-transparent',
        'solid-yellow' => 'bg-yellow-500 text-white hover:bg-yellow-600 inset-ring-transparent',
        'solid-indigo' => 'bg-indigo-500 text-white hover:bg-indigo-600 inset-ring-transparent',
        'outline-green' => 'bg-surface text-green-600 inset-ring-green-400 hover:bg-green-600 hover:text-white hover:inset-ring-transparent',
        'outline-cyan' => 'bg-surface text-cyan-600 inset-ring-cyan-400 hover:bg-cyan-600 hover:text-white hover:inset-ring-transparent',
    ];
    $disabledVariants = [
        'primary' => 'bg-primary text-on-primary inset-ring-transparent',
        'ghost' => 'bg-transparent text-ink-muted inset-ring-transparent',
        'neutral' => 'bg-surface text-ink-faint inset-ring-border',
        'link' => 'bg-transparent text-ink-faint inset-ring-transparent',
        'text' => 'bg-transparent text-ink-faint inset-ring-transparent',
        'dashed' => 'bg-surface text-ink-faint inset-ring-transparent outline-1 -outline-offset-1 outline-dashed outline-border',
        'tone-success' => 'bg-success-soft text-success-ink inset-ring-transparent',
        'tone-warning' => 'bg-warning-soft text-warning-ink inset-ring-transparent',
        'tone-danger' => 'bg-danger-soft text-danger-ink inset-ring-transparent',
        'tone-info' => 'bg-info-soft text-info-ink inset-ring-transparent',
        'gray' => 'bg-gray-50 text-gray-600 inset-ring-gray-500/10 dark:bg-gray-400/10 dark:text-gray-400 dark:inset-ring-gray-400/20',
        'red' => 'bg-red-50 text-red-700 inset-ring-red-600/10 dark:bg-red-400/10 dark:text-red-400 dark:inset-ring-red-400/20',
        'yellow' => 'bg-yellow-50 text-yellow-800 inset-ring-yellow-600/20 dark:bg-yellow-400/10 dark:text-yellow-500 dark:inset-ring-yellow-400/20',
        'green' => 'bg-green-50 text-green-700 inset-ring-green-600/20 dark:bg-green-400/10 dark:text-green-400 dark:inset-ring-green-400/20',
        'blue' => 'bg-blue-50 text-blue-700 inset-ring-blue-700/10 dark:bg-blue-400/10 dark:text-blue-400 dark:inset-ring-blue-400/30',
        'indigo' => 'bg-indigo-50 text-indigo-700 inset-ring-indigo-700/10 dark:bg-indigo-400/10 dark:text-indigo-400 dark:inset-ring-indigo-400/30',
        'purple' => 'bg-purple-50 text-purple-700 inset-ring-purple-700/10 dark:bg-purple-400/10 dark:text-purple-400 dark:inset-ring-purple-400/30',
        'pink' => 'bg-pink-50 text-pink-700 inset-ring-pink-700/10 dark:bg-pink-400/10 dark:text-pink-400 dark:inset-ring-pink-400/20',
    ];
    $aliases = [
        'default' => 'neutral',
        'muted' => 'ghost',
        'secondary' => 'ghost',
        'success' => 'tone-success',
        'warning' => 'tone-warning',
        'danger' => 'tone-danger',
        'info' => 'tone-info',
    ];
    $key = $aliases[$variant] ?? $variant;
    $variants = $isDisabled ? $disabledVariants : $enabled;
    // `danger` and `ghost` restyle the variant they are on; a disabled button looks disabled.
    $dangerLooks = [
        'primary' => 'bg-danger text-white hover:opacity-90 inset-ring-transparent',
        'neutral' => 'bg-surface text-danger-ink inset-ring-danger hover:bg-danger-soft',
        'dashed' => 'bg-surface text-danger-ink inset-ring-transparent outline-1 -outline-offset-1 outline-dashed outline-danger hover:bg-danger-soft',
        'ghost' => 'bg-transparent text-danger-ink hover:bg-danger-soft inset-ring-transparent',
        'text' => 'bg-transparent text-danger-ink hover:bg-danger-soft inset-ring-transparent',
        'link' => 'bg-transparent text-danger-ink hover:opacity-80 inset-ring-transparent',
    ];
    $ghostLooks = [
        'primary' => 'bg-transparent text-primary-ink inset-ring-primary hover:bg-primary-soft',
        'neutral' => 'bg-transparent text-ink inset-ring-border-strong hover:bg-surface-hover',
        'dashed' => 'bg-transparent text-ink inset-ring-transparent outline-1 -outline-offset-1 outline-dashed outline-border-strong hover:text-primary-ink',
    ];
    $look = $variants[$key] ?? $variants['gray'];
    // `done`: the success tone of the variant. The look of a disabled button wins.
    $doneKnown = $done !== null || (int) $doneFor > 0;
    $isDone = $done !== null && (bool) $done;
    $doneLooks = [
        'primary' => 'bg-success text-white hover:opacity-90 inset-ring-transparent',
        'neutral' => 'bg-surface text-success-ink inset-ring-success hover:bg-success-soft',
        'dashed' => 'bg-surface text-success-ink inset-ring-transparent outline-1 -outline-offset-1 outline-dashed outline-success hover:bg-success-soft',
        'ghost' => 'bg-transparent text-success-ink hover:bg-success-soft inset-ring-transparent',
        'text' => 'bg-transparent text-success-ink hover:bg-success-soft inset-ring-transparent',
        'link' => 'bg-transparent text-success-ink hover:opacity-80 inset-ring-transparent',
    ];
    $doneLook = str_starts_with($key, 'solid-') ? $doneLooks['primary'] : ($doneLooks[$key] ?? 'bg-success-soft text-success-ink inset-ring-transparent hover:opacity-90');
    if (! $isDisabled) {
        if ($danger && $ghost && in_array($key, ['primary', 'neutral'], true)) {
            $look = 'bg-transparent text-danger-ink inset-ring-danger hover:bg-danger-soft';
        } elseif ($danger && isset($dangerLooks[$key])) {
            $look = $dangerLooks[$key];
        } elseif ($ghost && isset($ghostLooks[$key])) {
            $look = $ghostLooks[$key];
        }
    }
    $enabledLook = $look;
    if ($isDone && ! $disabled) {
        $look = $doneLook;
    }

    // Expressive layer (data-motion / data-look), as the Vue button: a press and a 1px lift on enabled buttons, a soft
    // shadow on filled ones. Link and text buttons stay flat; disabled and loading ones do nothing.
    $lively = ! $isDisabled && ! in_array($key, ['link', 'text'], true);
    $filled = ! $isDisabled && ($key === 'primary' || str_starts_with($key, 'solid-'));

    // The glow layer is out of flow and `hidden` until the look switch; its sweep turns under the motion switch. The only
    // class the button itself gains is `depth:relative`, so without the switches it renders as it does without the option.
    $glowing = $glow && ! $isDisabled && ! in_array($key, ['link', 'text'], true);
    $glowRing = 'pointer-events-none absolute -inset-[3px] hidden overflow-hidden rounded-[inherit] p-[2px] opacity-70 depth:block [mask-image:linear-gradient(#000_0_0),linear-gradient(#000_0_0)] [mask-clip:content-box,border-box] [mask-composite:exclude]';
    $glowSweep = 'absolute top-1/2 left-1/2 aspect-square w-[200%] -translate-x-1/2 -translate-y-1/2 bg-[image:conic-gradient(from_0deg,transparent,var(--color-primary)_25%,transparent_50%,var(--color-info)_75%,transparent)] expressive:animate-spin-slow';

    $classes = [
        'inline-flex items-center justify-center gap-1.5 font-semibold inset-ring transition-all',
        $look,
        $iconOnly ? 'shrink-0 '.($circles[$size] ?? $circles['sm']) : ($sizes[$size] ?? $sizes['sm']),
        $shapes[$shape] ?? $shapes['default'],
        'expressive:active:scale-[.97] expressive:active:duration-120 expressive:hover:-translate-y-px' => $lively,
        'depth:shadow-soft depth:hover:shadow-lift' => $filled,
        'depth:relative' => $glowing,
        // Forced colours: an edge, or the colour of a link; a dashed button has its outline. A disabled link is grey there.
        'forced-colors:border forced-colors:border-[ButtonText]' => ! in_array($key, ['link', 'dashed'], true),
        'forced-colors:text-[LinkText]' => $key === 'link' && ! $disabled,
        'w-full' => $block,
        'pointer-events-none select-none opacity-40 cursor-not-allowed! forced-colors:opacity-100 forced-colors:border-[GrayText] forced-colors:outline-[GrayText] forced-colors:text-[GrayText]' => $disabled,
        // Without `pointer-events-none`, so a tooltip on it still opens.
        'select-none opacity-40 cursor-not-allowed!' => $loading && ! $disabled,
    ];
    $bindings = [
        'data-state' => $isDone ? 'done' : null,
        'aria-busy' => $loading ? 'true' : null,
        'aria-disabled' => $isDisabled ? 'true' : null,
        'aria-label' => $ariaLabel ?: null,
        'title' => $title ?: null,
    ];
    if ($isButton) {
        $bindings += ['type' => in_array($nativeType, ['button', 'submit', 'reset'], true) ? $nativeType : 'button', 'disabled' => (bool) $disabled];
    } else {
        // A disabled link leaves the tab order; it has no `disabled` attribute to do that.
        $bindings += ['href' => $url ?: null, 'tabindex' => $disabled ? '-1' : null];
    }
    // motion-reduce: an infinite spin never settles under the tokens clamp and would flicker; the ring is static there.
    $doneConfig = \IspaTech\Element\Blade\Js::from(['look' => $enabledLook, 'doneLook' => $doneLook, 'doneFor' => max(0, (int) $doneFor)]);
    // An icon of the page keeps its 16px in every state. Without one the button is as wide as its label (the negative margin
    // takes the gap back), and the slot grows for the check when the script sets `data-state="done"`.
    $hasIcon = trim(is_string($icon) || $icon instanceof \Illuminate\Contracts\Support\Htmlable ? (string) $icon : '') !== '';
    $slotClass = 'inline-grid shrink-0 place-items-center '.match (true) {
        $hasIcon => 'size-4',
        (bool) $loading => 'h-4 overflow-hidden transition-[width,margin] duration-base ease-smooth w-4',
        default => 'h-4 overflow-hidden transition-[width,margin] duration-base ease-smooth w-0 -me-1.5 [[data-state=done]>&]:me-0 [[data-state=done]>&]:w-4',
    };
    $doneCheck = '<svg class="size-4 expressive:animate-icon-pop"'.($isDone ? '' : ' hidden').' x-bind:hidden="!done" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-part="done-icon"><path d="M3.5 8.5l3 3 6-6.5" /></svg>';
    $spinner = (in_array($size, ['md', 'lg'], true) ? 'h-4 w-4' : 'h-3 w-3').' rounded-full border-2 border-current border-r-transparent animate-spin motion-reduce:animate-none forced-colors:border-r-[ButtonFace]';
@endphp
<{{ $tag }} {{ $attributes->class($classes)->merge($bindings) }}@if ($doneKnown) x-data="ispaButtonDone({{ $doneConfig }})" @endif>@if ($glowing)<span data-part="glow" class="{{ $glowRing }}" aria-hidden="true"><span data-part="glow-sweep" class="{{ $glowSweep }}"></span></span>@endif @if ($doneKnown)<span class="{{ $slotClass }}" data-part="icon-slot"><span @if ($isDone) hidden @endif x-bind:hidden="done" data-part="icon">@if ($loading)<span class="i-button__icon {{ $spinner }}" aria-hidden="true"></span>@else{{ is_string($icon) || $icon instanceof \Illuminate\Contracts\Support\Htmlable ? $icon : '' }}@endif</span>{!! $doneCheck !!}</span>@elseif ($loading)<span class="i-button__icon {{ $spinner }}" aria-hidden="true"></span>@else{{ is_string($icon) || $icon instanceof \Illuminate\Contracts\Support\Htmlable ? $icon : '' }}@endif{{ $left ?? '' }}{{ $slot }}{{ $right ?? '' }}@if ($doneKnown)<span class="sr-only" data-part="done-text"@if (! $isDone) hidden @endif x-bind:hidden="!done">{{ __('ispa-element::element.button.done') }}</span>@endif</{{ $tag }}>
