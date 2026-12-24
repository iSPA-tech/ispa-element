{{--
  What it does: Small label for a category or a state, in a preset or a custom colour, with an optional close button.
  How to use it: props color, closable, bordered; slots default, icon. The close button fires a cancelable `close` event on
  the tag (`x-on:close="..."`); the tag hides itself unless a listener calls `$event.preventDefault()`.
  Footprint: fixed, height 22px.
  Vue twin: i-tag.
--}}
@props([
    'color' => 'default',
    'closable' => false,
    'bordered' => true,
])
@php
    $tones = [
        'default' => 'bg-surface-sunken text-ink border-border',
        'success' => 'bg-success-soft text-success-ink border-success/25',
        'processing' => 'bg-info-soft text-info-ink border-info/25',
        'warning' => 'bg-warning-soft text-warning-ink border-warning/25',
        'error' => 'bg-danger-soft text-danger-ink border-danger/25',
        'magenta' => 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200 dark:bg-fuchsia-400/10 dark:text-fuchsia-400 dark:border-fuchsia-400/20',
        'pink' => 'bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-400/10 dark:text-pink-400 dark:border-pink-400/20',
        'red' => 'bg-red-50 text-red-700 border-red-200 dark:bg-red-400/10 dark:text-red-400 dark:border-red-400/20',
        'volcano' => 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-400/10 dark:text-orange-400 dark:border-orange-400/20',
        'orange' => 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-400/10 dark:text-amber-400 dark:border-amber-400/20',
        'gold' => 'bg-yellow-50 text-yellow-700 border-yellow-200 dark:bg-yellow-400/10 dark:text-yellow-500 dark:border-yellow-400/20',
        'yellow' => 'bg-yellow-50 text-yellow-700 border-yellow-200 dark:bg-yellow-400/10 dark:text-yellow-500 dark:border-yellow-400/20',
        'lime' => 'bg-lime-50 text-lime-700 border-lime-200 dark:bg-lime-400/10 dark:text-lime-400 dark:border-lime-400/20',
        'green' => 'bg-green-50 text-green-700 border-green-200 dark:bg-green-400/10 dark:text-green-400 dark:border-green-400/20',
        'cyan' => 'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-400/10 dark:text-cyan-400 dark:border-cyan-400/20',
        'blue' => 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-400/10 dark:text-blue-400 dark:border-blue-400/20',
        'geekblue' => 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-400/10 dark:text-indigo-400 dark:border-indigo-400/20',
        'purple' => 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-400/10 dark:text-purple-400 dark:border-purple-400/20',
        // For a class of the page. `:where` has no specificity, so that class can also set the border.
        'none' => '[:where(&)]:border-transparent',
    ];
    // A custom opaque colour (`#rgb`, `#rrggbb`, `rgb(r, g, b)`) fills the tag. The text is black or white, whichever has more contrast.
    $custom = null;
    if (! isset($tones[$color])) {
        $value = (string) \IspaTech\Element\Blade\Support::cssColor($color);
        $channels = null;
        if (preg_match('/^#([0-9a-f]{3}|[0-9a-f]{6})$/i', $value, $hex)) {
            $full = strlen($hex[1]) === 3 ? preg_replace('/./', '$0$0', $hex[1]) : $hex[1];
            $channels = [hexdec(substr($full, 0, 2)), hexdec(substr($full, 2, 2)), hexdec(substr($full, 4, 2))];
        } elseif (preg_match('/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)\s*(?:[,\/]\s*(?:1(?:\.0*)?|100%)\s*)?\)$/i', $value, $rgb)) {
            $channels = [(int) $rgb[1], (int) $rgb[2], (int) $rgb[3]];
        }
        if ($channels) {
            [$x, $y, $z] = array_map(fn ($v) => $v / 255 <= 0.03928 ? $v / 255 / 12.92 : (($v / 255 + 0.055) / 1.055) ** 2.4, $channels);
            $l = 0.2126 * $x + 0.7152 * $y + 0.0722 * $z;
            $text = 1.05 / ($l + 0.05) >= ($l + 0.05) / 0.05 ? '#ffffff' : '#000000';
            $custom = 'background-color: '.$value.'; border-color: '.$value.'; color: '.$text;
        }
    }
    $tone = $custom ? '' : ($tones[$color] ?? $tones['default']);
@endphp
<span {{ $attributes->class(['i-tag me-2 inline-flex h-[22px] items-center gap-1 rounded-sm border px-[7px] text-xs/5 whitespace-nowrap', $tone, 'border-transparent' => ! $bordered])->merge(array_filter(['style' => $custom])) }}>
    @isset($icon){{ $icon }}@endisset
    {{ $slot }}
    @if ($closable)
        <button
            type="button"
            class="-me-1 inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-sm transition-colors duration-fast hover:bg-current/15 motion-reduce:transition-none"
            aria-label="{{ __('ispa-element::element.tag.close') }}"
            data-part="close"
            x-data
            x-on:click="const tag = $el.closest('.i-tag'); if (tag.dispatchEvent(new CustomEvent('close', { bubbles: true, cancelable: true, detail: $event }))) { const all = [...tag.parentElement.querySelectorAll(':scope > .i-tag > [data-part=close]')], at = all.indexOf($el); if (document.activeElement === $el) (all[at + 1] ?? all[at - 1])?.focus(); tag.remove() }"
        >
            <svg class="size-3" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="{{ \IspaTech\Element\Blade\Support::CLOSE_ICON }}" /></svg>
        </button>
    @endif
</span>
