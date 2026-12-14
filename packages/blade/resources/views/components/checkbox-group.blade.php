{{--
  What it does: Set of checkboxes that holds the list of chosen values.
  How to use it: props modelValue, options, disabled, name; slots default. `options` is a list of values, or of
  ['label' => ..., 'value' => ..., 'disabled' => ...]. Without options, put `x-ispa::checkbox` elements with a
  `value` in the slot: they take the group's `name`, `disabled` and `modelValue`.
  The boxes post as `name[]`, refill from `old()`, and carry the error state of the name. Read the list on the page
  with `x-on:change` on the group (a native change event bubbles up from the boxes).
  Vue twin: i-checkbox-group.
--}}
@props([
    'modelValue' => [],
    'options' => [],
    'disabled' => false,
    'name' => '',
])
@php
    use IspaTech\Element\Blade\Support;

    $items = array_values(array_map(fn ($option) => is_array($option) || is_object($option)
        ? ['label' => (string) data_get($option, 'label', data_get($option, 'value')), 'value' => data_get($option, 'value'), 'disabled' => (bool) data_get($option, 'disabled', false)]
        : ['label' => (string) $option, 'value' => $option, 'disabled' => false], is_iterable($options) ? [...$options] : []));
    $selected = is_array($modelValue) ? $modelValue : [];
    $field = Support::field($name === '' ? null : rtrim($name, '[]'));
    $pageClass = (string) $attributes->get('class');
    $display = preg_match('/(?:^|\s)!?(?:flex|grid|block|inline-block|inline-grid|inline|contents|hidden|table)(?=\s|$)/', $pageClass) ? '' : 'inline-flex';
@endphp
<div {{ $attributes->class(['i-checkbox-group flex-wrap gap-x-4 gap-y-2', $display])->merge(['role' => 'group', 'aria-describedby' => $field['describedby']]) }}>
    @if (isset($slot) && filled($slot))
        {{ $slot }}
    @else
        @foreach ($items as $item)
            <x-ispa::checkbox :value="$item['value']" :name="$name" :model-value="$selected" :disabled="$disabled || $item['disabled']">{{ $item['label'] }}</x-ispa::checkbox>
        @endforeach
    @endif
</div>
