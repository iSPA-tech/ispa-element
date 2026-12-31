{{--
  What it does: Set of radios or joined button segments that holds the one chosen value.
  How to use it: props modelValue, options, disabled, name, optionType, buttonStyle, size, cols; slots default. `options`
  is a list of values, or of ['label' => ..., 'value' => ..., 'disabled' => ..., 'description' => ..., 'extra' => ...].
  `option-type="card"` draws each option as a bordered card (the whole card is the label); `cols` is the number of
  card columns from 640px up. Without options, put
  `x-ispa::radio` or `x-ispa::radio-button` elements in the slot and give the group a `name`.
  The radios are native: the arrow keys move and choose, the group posts `name` and refills from `old()`. The group
  is a `radiogroup` that carries the error state of the name. With no `name` a shared one is made up for `options`.
  Read the choice on the page with `x-on:change` on the group.
  Vue twin: i-radio-group.
--}}
@props([
    'modelValue' => null,
    'options' => [],
    'disabled' => false,
    'name' => '',
    'optionType' => 'default',
    'buttonStyle' => 'outline',
    'size' => 'base',
    'cols' => 1,
])
@php
    use IspaTech\Element\Blade\Support;

    $items = array_values(array_map(fn ($option) => is_array($option) || is_object($option)
        ? ['label' => (string) data_get($option, 'label', data_get($option, 'value')), 'value' => data_get($option, 'value'), 'disabled' => (bool) data_get($option, 'disabled', false), 'description' => (string) data_get($option, 'description', ''), 'extra' => (string) data_get($option, 'extra', '')]
        : ['label' => (string) $option, 'value' => $option, 'disabled' => false, 'description' => '', 'extra' => ''], is_iterable($options) ? [...$options] : []));
    $field = Support::field($name === '' ? null : $name);
    $describedby = collect([$attributes->get('aria-describedby'), $field['describedby']])->filter()->implode(' ') ?: null;
    $shared = $name !== '' ? $name : Support::id('radio');
    $asButtons = $optionType === 'button';
    $pageClass = (string) $attributes->get('class');
    $asCards = $optionType === 'card';
    $columns = max(1, (int) $cols);
    $str = fn ($v) => is_bool($v) ? ($v ? 'true' : 'false') : (string) $v;
    $current = $modelValue;
    // After a failed request the last input decides, when it holds this name.
    if ($asCards && $name !== '' && request()->hasSession()) {
        $missing = new \stdClass;
        $old = Support::old(Support::dotName($name), $missing);
        if ($old !== $missing && ! is_array($old)) {
            $current = $old;
        }
    }
    $display = preg_match('/(?:^|\s)!?(?:flex|grid|block|inline-block|inline-grid|inline|contents|hidden|table)(?=\s|$)/', $pageClass) ? '' : 'inline-flex';
@endphp
<div {{ $attributes->except('aria-describedby')->class($asCards ? ['i-radio-group grid grid-cols-1 gap-3 sm:[grid-template-columns:repeat(var(--cols),minmax(0,1fr))]'] : ['i-radio-group flex-wrap items-center gap-y-2 [&.flex-col]:items-start', $display])->merge(array_filter([
    'style' => $asCards ? '--cols: '.$columns : null,
    'role' => 'radiogroup',
    'data-option-type' => $optionType,
    'aria-invalid' => $field['invalid'] ? 'true' : null,
    'aria-describedby' => $describedby,
])) }}>
    @if (isset($slot) && filled($slot))
        {{ $slot }}
    @elseif ($asCards)
        @foreach ($items as $item)
            @php $off = $disabled || $item['disabled']; @endphp
            {{-- The whole card is the label, so a click anywhere chooses; the radio stays native for the keyboard and forms. --}}
            <label data-part="card" class="i-radio-card flex items-start gap-3 rounded-lg border border-border-strong bg-surface p-4 text-sm text-ink transition-[box-shadow,border-color] duration-fast ease-standard has-checked:border-primary-mark has-checked:ring-2 has-checked:ring-primary-mark has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus has-disabled:bg-surface-sunken has-disabled:text-ink-faint motion-reduce:transition-none {{ $off ? 'cursor-not-allowed' : 'cursor-pointer hover:border-primary' }}">
                <input class="mt-0.5 size-4 shrink-0 cursor-[inherit] appearance-none rounded-full bg-surface inset-ring inset-ring-border-strong transition-[box-shadow] duration-fast ease-standard checked:inset-ring-[5px] checked:inset-ring-primary-mark disabled:bg-surface-sunken disabled:checked:inset-ring-border-strong motion-reduce:transition-none forced-colors:border forced-colors:border-[CanvasText] forced-colors:checked:border-[5px] forced-colors:checked:border-[Highlight] forced-colors:disabled:border-[GrayText] forced-colors:disabled:checked:border-[GrayText] {{ Support::NATIVE_CONTROL_RESET }}" type="radio" name="{{ $shared }}" value="{{ $str($item['value']) }}" @checked($current !== null && $str($current) === $str($item['value'])) @disabled($off) />
                <span class="flex min-w-0 flex-1 flex-col gap-1">
                    <span class="font-semibold break-words" data-part="label">{{ $item['label'] }}</span>
                    @if ($item['description'] !== '')
                        <span class="break-words text-ink-muted" data-part="description">{{ $item['description'] }}</span>
                    @endif
                </span>
                @if ($item['extra'] !== '')
                    <span class="shrink-0 ps-2 font-semibold" data-part="extra">{{ $item['extra'] }}</span>
                @endif
            </label>
        @endforeach
    @elseif ($asButtons)
        @foreach ($items as $item)
            <x-ispa::radio-button :value="$item['value']" :name="$shared" :model-value="$modelValue" :size="$size" :button-style="$buttonStyle" :disabled="$disabled || $item['disabled']">{{ $item['label'] }}</x-ispa::radio-button>
        @endforeach
    @else
        @foreach ($items as $item)
            <x-ispa::radio :value="$item['value']" :name="$shared" :model-value="$modelValue" :disabled="$disabled || $item['disabled']">{{ $item['label'] }}</x-ispa::radio>
        @endforeach
    @endif
</div>
