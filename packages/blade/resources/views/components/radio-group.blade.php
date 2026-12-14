{{--
  What it does: Set of radios or joined button segments that holds the one chosen value.
  How to use it: props modelValue, options, disabled, name, optionType, buttonStyle, size; slots default. `options`
  is a list of values, or of ['label' => ..., 'value' => ..., 'disabled' => ...]. Without options, put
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
])
@php
    use IspaTech\Element\Blade\Support;

    $items = array_values(array_map(fn ($option) => is_array($option) || is_object($option)
        ? ['label' => (string) data_get($option, 'label', data_get($option, 'value')), 'value' => data_get($option, 'value'), 'disabled' => (bool) data_get($option, 'disabled', false)]
        : ['label' => (string) $option, 'value' => $option, 'disabled' => false], is_iterable($options) ? [...$options] : []));
    $field = Support::field($name === '' ? null : $name);
    $shared = $name !== '' ? $name : Support::id('radio');
    $asButtons = $optionType === 'button';
    $pageClass = (string) $attributes->get('class');
    $display = preg_match('/(?:^|\s)!?(?:flex|grid|block|inline-block|inline-grid|inline|contents|hidden|table)(?=\s|$)/', $pageClass) ? '' : 'inline-flex';
@endphp
<div {{ $attributes->class(['i-radio-group flex-wrap items-center gap-y-2 [&.flex-col]:items-start', $display])->merge(array_filter([
    'role' => 'radiogroup',
    'data-option-type' => $optionType,
    'aria-invalid' => $field['invalid'] ? 'true' : null,
    'aria-describedby' => $field['describedby'],
])) }}>
    @if (isset($slot) && filled($slot))
        {{ $slot }}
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
