{{--
  What it does: Text field that suggests values while the person types; any text is allowed.
  How to use it: props name, value (or modelValue), options, placeholder, disabled, allowClear, filterOption, size, status.
  `options` is a list of plain values or of ['value' => ..., 'label' => ..., 'disabled' => ...]; choosing one puts its value in the field.
  The field posts the typed text under `name` with no JavaScript. Alpine (`ispaAutoComplete`) filters the suggestions, which are in the
  document and closed, and drives the keys. `class` and `style` go to the root, `x-*` and `@*` attributes to the root, every other attribute to the input.
  Not supported: filterOption as a function (`false` keeps every suggestion), events (Alpine dispatches `change` and `search` on the root).
  Footprint: fluid, height 24px xs, 28px sm, 32px base, 36px md, 40px lg.
  Vue twin: i-auto-complete.
--}}
@props([
    'name' => null,
    'value' => null,
    'modelValue' => null,
    'options' => [],
    'placeholder' => '',
    'disabled' => false,
    'allowClear' => false,
    'filterOption' => true,
    'size' => 'base',
    'status' => '',
])
@php
    use IspaTech\Element\Blade\Options;
    use IspaTech\Element\Blade\Support;

    $on = fn ($flag) => ! in_array($flag, [false, null, 'false', 0, '0'], true);
    $disabled = $on($disabled);
    $allowClear = $on($allowClear);
    $size = Support::controlSize((string) $size);
    $entries = Options::fromArray(is_iterable($options) ? $options : []);
    $field = Support::field($name, $value ?? $modelValue);
    $describedby = collect([$attributes->get('aria-describedby'), $field['describedby']])->filter()->implode(' ') ?: null;
    $text = is_scalar($field['value']) ? (string) $field['value'] : '';
    $state = (string) $status !== '' ? (string) $status : ($field['invalid'] ? 'error' : '');
    $tone = $disabled ? Support::FIELD_TONE['default'] : (Support::FIELD_TONE[$state] ?? Support::FIELD_TONE['default']);
    $listId = Support::id('auto-complete');
    $pageClass = (string) $attributes->get('class', '');
    $widthDefault = preg_match('/(?:^|\s)!?(?:[\w-]+:)*(?:w-|size-|flex-|grow|basis-)/', $pageClass) ? '' : 'w-full';
    $config = \IspaTech\Element\Blade\Js::from(['value' => $text, 'disabled' => $disabled, 'filter' => $filterOption !== false && $filterOption !== 'false']);
    $stagger = 'expressive:animate-fade-in expressive:[animation-duration:120ms] expressive:[animation-delay:calc(var(--i)*15ms)]';
@endphp
<span {{ $attributes->filter(fn ($v, $k) => $k === 'class' || $k === 'style' || str_starts_with($k, 'x-') || str_starts_with($k, '@'))->class(['i-auto-complete relative inline-flex min-w-0 align-middle', Support::CONTROL_HEIGHT[$size], Support::FIELD_TEXT[$size], $widthDefault])->merge([
    'x-data' => "ispaAutoComplete({$config})",
    'x-modelable' => 'text',
]) }} data-size="{{ $size }}">
    <span class="flex min-w-0 flex-1 items-center gap-1.5 {{ Support::FIELD_BOX }} {{ Support::FIELD_RADIUS[$size] }} {{ Support::FIELD_PADDING[$size] }} {{ $tone }} {{ $disabled ? Support::FIELD_DISABLED : '' }}" data-part="field" data-focus-ring>
        <input
            {{ $attributes->except('aria-describedby')->filter(fn ($v, $k) => $k !== 'class' && $k !== 'style' && ! str_starts_with($k, 'x-') && ! str_starts_with($k, '@'))->class(['h-full min-w-0 flex-1 bg-transparent p-0 text-inherit outline-none placeholder:text-ink-faint disabled:cursor-not-allowed', Support::NATIVE_CONTROL_RESET])->merge([
                'name' => $name,
                'type' => 'text',
                'role' => 'combobox',
                'autocomplete' => 'off',
                'aria-autocomplete' => 'list',
                'aria-haspopup' => 'listbox',
                'aria-expanded' => 'false',
                'aria-controls' => $listId,
                'aria-invalid' => $state === 'error' ? 'true' : null,
                'aria-describedby' => $describedby,
                'value' => $text,
                'placeholder' => $placeholder !== '' ? $placeholder : null,
            ]) }}
            data-part="input"
            @disabled($disabled)
        />
        @if ($allowClear && ! $disabled)
            <button type="button" tabindex="-1" class="relative flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-faint before:absolute before:-inset-1 hover:text-ink-muted" aria-label="{{ __('ispa-element::element.select.clear') }}" data-part="clear" @if ($text === '') hidden @endif>
                <svg class="size-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="{{ Support::CLOSE_ICON }}" /></svg>
            </button>
        @endif
    </span>
    <div
        id="{{ $listId }}"
        class="i-select-list fixed top-0 left-0 z-2100 max-h-64 animate-fade-in overflow-y-auto not-data-placement:invisible rounded-lg bg-surface p-1 text-sm text-ink shadow-lg inset-ring inset-ring-border expressive:animate-pop-in expressive:[animation-duration:160ms] expressive:data-[placement^=top]:origin-bottom expressive:data-[placement^=bottom]:origin-top expressive:data-[placement^=left]:origin-right expressive:data-[placement^=right]:origin-left depth:bg-glass depth:backdrop-blur-md depth:inset-ring-glass-line depth:shadow-lift"
        role="listbox"
        @if (filled($attributes->get('aria-label') ?? $placeholder)) aria-label="{{ $attributes->get('aria-label') ?? $placeholder }}" @endif
        data-class-active="bg-surface-sunken"
        hidden
    >
        @foreach ($entries as $index => $entry)
            <div
                id="{{ $listId }}-option-{{ $index }}"
                @class(['flex h-8 cursor-pointer items-center rounded-md px-3', 'cursor-not-allowed text-ink-faint' => $entry['disabled'], $stagger => $index < 8])
                @if ($index < 8) style="--i: {{ $index }}" @endif
                role="option"
                aria-selected="false"
                @if ($entry['disabled']) aria-disabled="true" @endif
                data-value="{{ $entry['value'] }}"
                data-label="{{ $entry['label'] }}"
            ><span class="truncate">{{ $entry['label'] }}</span></div>
        @endforeach
    </div>
</span>
