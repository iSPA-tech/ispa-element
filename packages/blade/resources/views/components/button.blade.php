{{--
  What it does: Action button that also renders as a link, with colour variants, five sizes and a loading state.
  How to use it: props variant, shape, size, loading, disabled, block, as, to, href, nativeType, ariaLabel, title, danger, ghost, icon, glow; slots icon, left, default, right.
  Vue twin: i-button. There is no router here: `to` (a string) and `href` both make a plain link. The `icon` prop is markup (a string or an Htmlable); the `icon` slot overrides it.
--}}
@props([
    'variant' => 'default',
    'shape' => 'default',
    'size' => 'sm',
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
])
@php
    // Disabled when explicitly disabled or while loading.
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
    // Brand and neutral variants need no dark: classes, because the tokens swap in dark mode.
    $enabled = [
        'primary' => 'bg-primary text-on-primary hover:bg-primary-hover inset-ring-transparent',
        'ghost' => 'bg-transparent text-ink-muted hover:bg-surface-sunken hover:text-ink inset-ring-transparent',
        'neutral' => 'bg-surface text-ink inset-ring-border-strong hover:bg-surface-hover',
        // The ant-design styles: text in the brand colour, and a neutral button with a dashed edge (an outline, so
        // it adds nothing to the height).
        'link' => 'bg-transparent text-primary-ink hover:text-primary inset-ring-transparent',
        // ant-design's text button: the full text colour, no edge, a soft fill on hover.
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
    if (! $isDisabled) {
        if ($danger && $ghost && in_array($key, ['primary', 'neutral'], true)) {
            $look = 'bg-transparent text-danger-ink inset-ring-danger hover:bg-danger-soft';
        } elseif ($danger && isset($dangerLooks[$key])) {
            $look = $dangerLooks[$key];
        } elseif ($ghost && isset($ghostLooks[$key])) {
            $look = $ghostLooks[$key];
        }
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
        $sizes[$size] ?? $sizes['sm'],
        $shapes[$shape] ?? $shapes['default'],
        'expressive:active:scale-[.97] expressive:active:duration-120 expressive:hover:-translate-y-px' => $lively,
        'depth:shadow-soft depth:hover:shadow-lift' => $filled,
        'depth:relative' => $glowing,
        'w-full' => $block,
        'pointer-events-none select-none opacity-40 cursor-not-allowed!' => $isDisabled,
    ];
    $bindings = [
        'aria-busy' => $loading ? 'true' : null,
        'aria-disabled' => $isDisabled ? 'true' : null,
        'aria-label' => $ariaLabel ?: null,
        'title' => $title ?: null,
    ];
    if ($isButton) {
        $bindings += ['type' => in_array($nativeType, ['button', 'submit', 'reset'], true) ? $nativeType : 'button', 'disabled' => $isDisabled];
    } else {
        // A disabled link leaves the tab order; it has no `disabled` attribute to do that.
        $bindings += ['href' => $url ?: null, 'tabindex' => $isDisabled ? '-1' : null];
    }
    // motion-reduce: an infinite spin never settles under the tokens clamp and would flicker; the ring is static there.
    $spinner = (in_array($size, ['md', 'lg'], true) ? 'h-4 w-4' : 'h-3 w-3').' rounded-full border-2 border-current border-r-transparent animate-spin motion-reduce:animate-none';
@endphp
<{{ $tag }} {{ $attributes->class($classes)->merge($bindings) }}>@if ($glowing)<span data-part="glow" class="{{ $glowRing }}" aria-hidden="true"><span data-part="glow-sweep" class="{{ $glowSweep }}"></span></span>@endif @if ($loading)<span class="i-button__icon {{ $spinner }}" aria-hidden="true"></span>@else{{ is_string($icon) || $icon instanceof \Illuminate\Contracts\Support\Htmlable ? $icon : '' }}@endif{{ $left ?? '' }}{{ $slot }}{{ $right ?? '' }}</{{ $tag }}>
