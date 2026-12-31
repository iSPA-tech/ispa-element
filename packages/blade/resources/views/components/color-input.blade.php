{{--
  What it does: A colour field with a native colour swatch, a hex text box, optional preset swatches and an optional contrast check against a background.
  How to use it: props modelValue (or value), presets, contrastWith, name, disabled, size, placeholder, status; slots none. The page listens for `ispa-color-change` (detail.value) on the root. Without JavaScript the hex box alone posts its value under `name`; Alpine (`ispaColorInput`) wires the swatch, the presets, the live contrast line and the error message.
  Footprint: fluid, height 28px sm, 32px base, 36px md, plus one row of 32px presets when given, plus one text line for the contrast.
  Vue twin: i-color-input.
--}}
@props([
    'modelValue' => null,
    'value' => null,
    'presets' => [],
    'contrastWith' => '',
    'name' => '',
    'disabled' => false,
    'size' => 'base',
    'placeholder' => '#000000',
    'status' => '',
])
@php
    use IspaTech\Element\Blade\Color;
    use IspaTech\Element\Blade\Support;

    // Literal class names so the Tailwind scanner finds them.
    $sizes = [
        'sm' => ['box' => 'h-7', 'swatch' => 'size-7', 'pad' => 'px-2', 'radius' => 'sm'],
        'base' => ['box' => 'h-8', 'swatch' => 'size-8', 'pad' => 'px-[11px]', 'radius' => 'base'],
        'md' => ['box' => 'h-9', 'swatch' => 'size-9', 'pad' => 'px-3', 'radius' => 'md'],
    ];
    $s = isset($sizes[$size]) ? $size : 'base';
    $dims = $sizes[$s];

    $field = Support::field($name, $modelValue ?? $value);
    $current = Color::parseHex(is_scalar($field['value']) ? (string) $field['value'] : '') ?? '';
    $list = array_values(array_unique(array_filter(array_map(fn ($p) => Color::parseHex(is_scalar($p) ? (string) $p : ''), is_array($presets) ? $presets : []))));
    $stop = max(0, (int) array_search($current, $list, true));
    $background = Color::parseHex((string) $contrastWith);
    $ratio = $background !== null && $current !== '' ? Color::contrastRatio($current, $background) : null;
    $pass = $ratio !== null && Color::passesAA($ratio);
    $words = [
        'contrast' => __('ispa-element::element.color_input.contrast'),
        'pass' => __('ispa-element::element.color_input.pass'),
        'fail' => __('ispa-element::element.color_input.fail'),
        'invalid' => __('ispa-element::element.color_input.invalid'),
    ];
    $contrastText = $ratio === null ? '' : str_replace('{ratio}', Color::formatRatio($ratio), $words['contrast']).' · '.($pass ? $words['pass'] : $words['fail']);

    $state = $status ?: ($field['invalid'] ? 'error' : '');
    $tone = $disabled ? Support::FIELD_TONE['default'] : (Support::FIELD_TONE[$state] ?? Support::FIELD_TONE['default']);
    $id = Support::id('color-input');
    $errorId = $id.'-error';
    $contrastId = $id.'-contrast';
    $describedby = collect([$attributes->get('aria-describedby'), $background !== null ? $contrastId : null, $errorId, $field['describedby']])->filter()->implode(' ');
    $config = \IspaTech\Element\Blade\Js::from(['strings' => $words, 'background' => $background ?? '']);
    $markOn = fn (string $hex) => Color::contrastRatio($hex, '#ffffff') >= Color::contrastRatio($hex, '#000000') ? 'text-white' : 'text-black';
    $check = 'M3.5 8.5l3 3 6-7';
@endphp
<div {{ $attributes->except('aria-describedby')->class('i-color-input flex min-w-0 flex-col gap-2') }} data-size="{{ $s }}" @if ($disabled) data-disabled="true" @endif x-data="ispaColorInput({{ $config }})">
    <div class="flex items-stretch gap-2">
        <input type="color" class="shrink-0 cursor-pointer appearance-none overflow-hidden border-0 bg-transparent p-0 inset-ring inset-ring-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-50 [&::-moz-color-swatch]:border-0 [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0 {{ $dims['swatch'] }} {{ Support::FIELD_RADIUS[$dims['radius']] }}" value="{{ $current ?: '#000000' }}" @disabled($disabled) aria-label="{{ __('ispa-element::element.color_input.choose') }}" data-part="swatch" x-on:input="onSwatchInput()" x-on:change="onSwatchChange()">
        <span class="flex min-w-0 flex-1 items-center {{ Support::FIELD_BOX }} {{ Support::FIELD_TEXT[$dims['radius']] }} {{ $dims['box'] }} {{ $dims['pad'] }} {{ Support::FIELD_RADIUS[$dims['radius']] }} {{ $tone }} {{ $disabled ? Support::FIELD_DISABLED : '' }}" data-part="field" data-focus-ring>
            <input type="text" id="{{ $id }}" class="h-full min-w-0 flex-1 bg-transparent p-0 text-inherit outline-none placeholder:text-ink-faint disabled:cursor-not-allowed {{ Support::NATIVE_CONTROL_RESET }}" inputmode="text" autocomplete="off" autocapitalize="off" spellcheck="false" @if ($name !== '') name="{{ $name }}" @endif @if ($placeholder !== '') placeholder="{{ $placeholder }}" @endif value="{{ $current }}" @disabled($disabled) aria-label="{{ __('ispa-element::element.color_input.hex') }}" @if ($state === 'error') aria-invalid="true" @endif aria-describedby="{{ $describedby }}" x-on:input="onHexInput()" x-on:blur="onHexCommit()" x-on:keydown="onHexKey($event)">
        </span>
    </div>
    <p id="{{ $errorId }}" class="m-0 text-xs text-danger-ink" aria-live="polite" hidden data-part="error"></p>
@if ($list !== [])
    <div class="flex flex-wrap gap-2" role="radiogroup" aria-label="{{ __('ispa-element::element.color_input.presets') }}" data-part="presets">
@foreach ($list as $index => $hex)
        <button type="button" role="radio" class="group grid size-8 shrink-0 cursor-pointer place-items-center rounded-full inset-ring inset-ring-black/15 forced-color-adjust-none transition-shadow duration-fast ease-standard motion-reduce:transition-none aria-checked:ring-2 aria-checked:ring-ink aria-checked:ring-offset-2 aria-checked:ring-offset-surface focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-50 expressive:duration-base" style="background-color: {{ $hex }}" aria-checked="{{ $hex === $current ? 'true' : 'false' }}" aria-label="{{ $hex }}" tabindex="{{ $index === $stop ? 0 : -1 }}" @disabled($disabled) data-part="preset" data-hex="{{ $hex }}" x-on:click="pick('{{ $hex }}')" x-on:keydown="onPresetKey($event, {{ $index }})">
            <svg class="hidden size-4 group-aria-checked:block {{ $markOn($hex) }}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{{ $check }}" /></svg>
        </button>
@endforeach
    </div>
@endif
@if ($background !== null)
    <p id="{{ $contrastId }}" class="group/contrast m-0 flex items-center gap-1.5 text-xs text-ink-muted data-[pass=false]:text-danger-ink data-[pass=true]:text-success-ink" aria-live="polite" @if ($ratio !== null) data-pass="{{ $pass ? 'true' : 'false' }}" @endif data-part="contrast">
        <svg class="hidden size-4 shrink-0 group-data-[pass=true]/contrast:block" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{{ $check }}" /></svg>
        <svg class="hidden size-4 shrink-0 group-data-[pass=false]/contrast:block" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
        <span data-part="contrast-text">{{ $contrastText }}</span>
    </p>
@endif
</div>
