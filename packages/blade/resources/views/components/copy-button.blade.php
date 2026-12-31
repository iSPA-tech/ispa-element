{{--
  What it does: A button that copies a value or the text of another element to the clipboard, then says so for a moment with a check mark and a spoken confirmation.
  How to use it: props value, target, variant, size, label, copiedLabel, failedLabel, timeout, disabled; slots default; events ispa-copy and ispa-copy-error (raised on the wrapper by the script).
  Footprint: fluid, the height of the chosen button size.
  Vue twin: i-copy-button.
--}}
@props([
    'value' => '',
    'target' => '',
    'variant' => 'default',
    'size' => 'sm',
    'label' => '',
    'copiedLabel' => '',
    'failedLabel' => '',
    'timeout' => 2000,
    'disabled' => false,
])
@php
    $labels = [
        'idle' => $label ?: __('ispa-element::element.copy.copy'),
        'copied' => $copiedLabel ?: __('ispa-element::element.copy.copied'),
        'failed' => $failedLabel ?: __('ispa-element::element.copy.failed'),
    ];
    $config = \IspaTech\Element\Blade\Js::from(['value' => (string) $value, 'target' => (string) $target, 'timeout' => (int) $timeout]);
    $icon = 'absolute size-4 expressive:transition-[scale,opacity] expressive:duration-fast expressive:ease-spring';
@endphp
<span {{ $attributes->class('i-copy-button group inline-flex') }} data-state="idle" x-data="ispaCopyButton({{ $config }})" data-labels="{{ json_encode($labels, JSON_UNESCAPED_UNICODE) }}">
    <x-ispa::button :variant="$variant" :size="$size" :disabled="$disabled" :aria-label="$slot->isNotEmpty() ? $labels['idle'] : ''" x-on:click="run()">
        <x-slot:icon>
            <span class="relative grid size-4 place-items-center" aria-hidden="true">
                <svg class="{{ $icon }} scale-100 opacity-100 group-data-[state=copied]:scale-50 group-data-[state=copied]:opacity-0 group-data-[state=failed]:opacity-0" viewBox="0 0 20 20" fill="currentColor"><path d="M7 3.5A1.5 1.5 0 018.5 2h3.879a1.5 1.5 0 011.06.44l3.122 3.12A1.5 1.5 0 0117 6.622V12.5a1.5 1.5 0 01-1.5 1.5h-1v-3.379a3 3 0 00-.879-2.121L10.5 5.379A3 3 0 008.379 4.5H7v-1z" /><path d="M4.5 6A1.5 1.5 0 003 7.5v9A1.5 1.5 0 004.5 18h7a1.5 1.5 0 001.5-1.5v-5.879a1.5 1.5 0 00-.44-1.06L9.44 6.44A1.5 1.5 0 008.378 6H4.5z" /></svg>
                <svg class="{{ $icon }} scale-50 opacity-0 group-data-[state=copied]:scale-100 group-data-[state=copied]:opacity-100" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" clip-rule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" /></svg>
                <svg class="absolute hidden size-4 text-danger-ink group-data-[state=failed]:block" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" clip-rule="evenodd" d="{{ \IspaTech\Element\Blade\Support::CLOSE_ICON }}" /></svg>
            </span>
        </x-slot:icon>
        @if ($slot->isNotEmpty()){{ $slot }}@else<span data-part="label" x-text="label">{{ $labels['idle'] }}</span>@endif
    </x-ispa::button>
    <span class="sr-only" role="status" aria-live="polite" data-part="live-region" x-text="announcement"></span>
</span>
