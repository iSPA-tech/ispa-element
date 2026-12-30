{{--
  What it does: Field that chooses a time of day with hour, minute and second columns, a 12 or 24 hour clock and steps.
  How to use it: props modelValue, valueFormat, format, use12Hours, hourStep, minuteStep, secondStep, allowClear, placeholder, disabled, size, status; also name, value; slot suffixIcon; events (Alpine, on the root) change, open-change, ok, text-error.
  Footprint: fluid, min-width 144px by default; a width class on the root changes it, height 24px xs, 28px sm, 32px base, 36px md, 40px lg.
  Needs: Alpine (`ispaTimePicker`) for the panel; the field works without it.
  Values are strings in `value-format` (default `HH:mm:ss`); `format` is what the field shows. The columns come from `format` (`HH:mm`: hours and minutes only),
  and `A` or `use-12-hours` gives a 12 hour clock with an AM or PM column.
  How it posts. Without JavaScript the field is a text input holding the time in `format`, named `name`: the server parses it with that format (it
  refills from `old()` and shows the error state of its name). With Alpine the visible input loses its `name` and a hidden input takes it, posting the time in `value-format`.
  `class`, `style` and `x-*` attributes go to the root, every other attribute to the input.
  The panel has no Vue twin label string for its dialog name: it takes the placeholder text.
  Text that is not accepted stays in its field, marked, with the reason under it, and the form is not sent: the script takes the hidden
  input out of the form until it is right. A choice that OK did not confirm yet is taken when the form is sent and when the person goes on to another control. The event
  `text-error` gives the reason, and an empty string when it is over.
  Vue twin: i-time-picker.
--}}
@props([
    'modelValue' => null,
    'valueFormat' => '',
    'format' => 'HH:mm:ss',
    'use12Hours' => false,
    'hourStep' => 1,
    'minuteStep' => 1,
    'secondStep' => 1,
    'allowClear' => true,
    'placeholder' => '',
    'disabled' => false,
    'size' => 'base',
    'status' => '',
    'name' => '',
    'value' => null,
])
@php
    use IspaTech\Element\Blade\Pickers;
    use IspaTech\Element\Blade\Support;

    $display = (string) $format !== '' ? (string) $format : 'HH:mm:ss';
    $postFormat = (string) $valueFormat !== '' ? (string) $valueFormat : 'HH:mm:ss';
    $s = Support::controlSize((string) $size);
    $disabled = Pickers::on($disabled);
    $allowClear = Pickers::on($allowClear);
    $field = Support::field($name, $modelValue ?? $value);
    $current = Pickers::text($field['value'], $postFormat, $display);
    $state = (string) $status !== '' ? (string) $status : ($field['invalid'] ? 'error' : '');
    $tone = $disabled ? Support::FIELD_TONE['default'] : (Support::FIELD_TONE[$state] ?? Support::FIELD_TONE['default']);
    $id = Support::id('time-picker');
    $panelId = $id.'-panel';
    $hint = (string) $placeholder !== '' ? (string) $placeholder : __('ispa-element::element.timepicker.placeholder');
    $describedby = collect([$attributes->get('aria-describedby'), $field['describedby']])->filter()->implode(' ') ?: null;
    $pageClass = (string) $attributes->get('class', '');
    $isRoot = fn ($v, $k) => $k === 'class' || $k === 'style' || str_starts_with((string) $k, 'x-') || str_starts_with((string) $k, '@');
    $config = json_encode([
        'range' => false,
        'format' => $display,
        'valueFormat' => $postFormat,
        'use12Hours' => Pickers::on($use12Hours),
        'hourStep' => max(1, (int) $hourStep),
        'minuteStep' => max(1, (int) $minuteStep),
        'secondStep' => max(1, (int) $secondStep),
        'value' => $current['value'] !== '' ? $current['value'] : null,
        'disabled' => $disabled,
        'allowClear' => $allowClear,
    ], JSON_UNESCAPED_UNICODE);
@endphp
<span {{ $attributes->filter($isRoot)->class(['i-picker group/picker relative inline-flex min-w-0 max-w-full items-center align-middle', Pickers::ROOT, Support::CONTROL_HEIGHT[$s], Support::FIELD_TEXT[$s], Pickers::width($pageClass, 'w-36')])->merge(['x-data' => "ispaTimePicker({$config})", 'x-modelable' => 'model']) }} data-size="{{ $s }}">
    <span class="flex {{ Pickers::FIELD_NOTED[$s] }} min-w-0 flex-1 items-center gap-1 {{ Support::FIELD_BOX }} {{ Support::FIELD_RADIUS[$s] }} {{ Pickers::PADDING[$s] }} {{ $tone }} {{ $disabled ? Support::FIELD_DISABLED : Pickers::FIELD_INVALID }}" data-part="field" data-focus-ring @if ($disabled) aria-disabled="true" @endif>
        <input {{ $attributes->filter(fn ($v, $k) => ! $isRoot($v, $k))->class(['h-full min-w-0 flex-1 bg-transparent p-0 text-inherit outline-none placeholder:text-ink-faint disabled:cursor-not-allowed', Support::NATIVE_CONTROL_RESET])->merge(array_filter([
            'id' => $id,
            'type' => 'text',
            'name' => $name ?: null,
            'value' => $current['text'],
            'placeholder' => $hint,
            'disabled' => $disabled,
            'autocomplete' => 'off',
            'aria-invalid' => $state === 'error' ? 'true' : null,
            'aria-describedby' => $describedby,
            'data-part' => 'input',
        ], fn ($v) => $v !== null && $v !== false)) }} />
        {!! Pickers::partial('suffix', ['canClear' => $allowClear && ! $disabled, 'icon' => 'clock', 'suffix' => $suffixIcon ?? null, 'clearLabel' => __('ispa-element::element.timepicker.clear')]) !!}
    </span>
    {!! Pickers::partial('error', ['id' => $id, 'kind' => 'timepicker']) !!}
    {!! Pickers::partial('time', ['panelId' => $panelId, 'label' => $hint, 'now' => true]) !!}
</span>
