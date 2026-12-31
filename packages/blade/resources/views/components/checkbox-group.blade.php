{{--
  What it does: Set of checkboxes that holds the list of chosen values.
  How to use it: props modelValue, options, disabled, name, look, max; slots default. `options` is a list of values, or of
  ['label' => ..., 'value' => ..., 'disabled' => ...]. Without options, put `x-ispa::checkbox` elements with a
  `value` in the slot: they take the group's `name`, `disabled` and `modelValue`.
  The boxes post as `name[]`, refill from `old()`, and carry the error state of the name. Read the list on the page
  with `x-on:change` on the group (a native change event bubbles up from the boxes).
  `look="chip"` draws each option as a pill. `max` is the most boxes that can be chosen: the script `ispaCheckboxGroup`
  disables the unchecked ones once reached and fills a polite live text that says why (the row is reserved).
  With a `name`, an `x-ispa::form` that posts sends one hidden `_ispa_fields[]` input for the group: after a failed request it
  tells an emptied group from a group of another form, which keeps its given value.
  Vue twin: i-checkbox-group.
--}}
@props([
    'modelValue' => [],
    'options' => [],
    'disabled' => false,
    'name' => '',
    'look' => 'default',
    'max' => 0,
])
@php
    use IspaTech\Element\Blade\Choices;
    use IspaTech\Element\Blade\Support;

    $items = array_values(array_map(fn ($option) => is_array($option) || is_object($option)
        ? ['label' => (string) data_get($option, 'label', data_get($option, 'value')), 'value' => data_get($option, 'value'), 'disabled' => (bool) data_get($option, 'disabled', false)]
        : ['label' => (string) $option, 'value' => $option, 'disabled' => false], is_iterable($options) ? [...$options] : []));
    $selected = is_array($modelValue) ? $modelValue : [];
    $field = Support::field($name === '' ? null : rtrim($name, '[]'));
    $describedby = collect([$attributes->get('aria-describedby'), $field['describedby']])->filter()->implode(' ') ?: null;
    $pageClass = (string) $attributes->get('class');
    $chip = $look === 'chip';
    $limit = max(0, (int) $max);
    $maxConfig = \IspaTech\Element\Blade\Js::from(['max' => $limit, 'text' => str_replace('{max}', (string) $limit, __('ispa-element::element.checkbox_group.max'))]);
    $display = preg_match('/(?:^|\s)!?(?:flex|grid|block|inline-block|inline-grid|inline|contents|hidden|table)(?=\s|$)/', $pageClass) ? '' : 'inline-flex';
@endphp
<div {{ $attributes->except('aria-describedby')->class(['i-checkbox-group flex-wrap', $chip ? 'gap-2' : 'gap-x-4 gap-y-2', $display])->merge(['role' => 'group', 'data-look' => $look, 'aria-describedby' => $describedby]) }} @if ($limit > 0) x-data="ispaCheckboxGroup({{ $maxConfig }})" @endif>
    @if (isset($slot) && filled($slot))
        {{ $slot }}
    @else
        @foreach ($items as $item)
            <x-ispa::checkbox :value="$item['value']" :name="$name" :model-value="$selected" :disabled="$disabled || $item['disabled']" :marker="false">{{ $item['label'] }}</x-ispa::checkbox>
        @endforeach
    @endif
    {{ Choices::marker($name, (bool) $disabled) }}
    @if ($limit > 0)
        {{-- The row is reserved from the start, so the text appearing moves nothing; the live region exists before it speaks. --}}
        <p class="min-h-5 basis-full text-xs text-ink-muted" aria-live="polite" data-part="max" x-text="message"></p>
    @endif
</div>
