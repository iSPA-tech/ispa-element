{{--
  What it does: Field that chooses a day, week, month, quarter or year from a calendar, with typing, presets and an optional time.
  How to use it: props modelValue, valueFormat, format, inputFormats, picker, showTime, allowClear, placeholder, presets, disabled, size, status; also name, value, disabledDates, min, max; slot suffixIcon (`<x-slot:suffixIcon>`); events (Alpine, on the root) change, open-change, ok, text-error.
  Footprint: fluid, min-width 192px by default; a width class on the root changes it, height 24px xs, 28px sm, 32px base, 36px md, 40px lg.
  Needs: Alpine (`ispaDatePicker`) for the panel; the field itself works without it.
  Values are strings, no dayjs: `value-format` (default `YYYY-MM-DD`, with `show-time` `YYYY-MM-DD HH:mm:ss`) is the format of `model-value`
  and of the value that is posted; `format` is what the field shows (default `YYYY-MM-DD`; `DD/MM/YYYY` on a Vietnamese page).
  A `week`, `month`, `quarter` or `year` value is the first day of that period.
  How it posts. Without JavaScript the field is a text input holding the value in `format`, named `name`: the server parses it
  with that format (it refills from `old()` and shows the error state of its name). With Alpine the visible text input loses its
  `name` and a hidden input takes it, posting the value in `value-format`. So `name` carries the display text without JavaScript and the
  `value-format` value with it; pass the same `format` and `value-format` (the default for a vi page differs) when the server must read both the same way.
  `disabledDate` of the Vue twin is `:disabled-dates` (ISO dates, or `[from, to]` ranges of them) plus `min` and `max`: Blade cannot pass a function.
  `class` and `style` go to the root, `x-*` attributes too (`x-model` binds the value); every other attribute goes to the input.
  The panel is in the component (closed, `hidden`), placed by Alpine under the field like a select's list.
  Text that is not accepted or that names a blocked day stays in its field, marked, with the reason under it, and the form is not sent: the script takes the hidden
  input out of the form until it is right. A choice that OK did not confirm yet is taken when the form is sent and when the person goes on to another control. The event
  `text-error` gives the reason, and an empty string when it is over.
  Vue twin: i-date-picker.
--}}
@props([
    'modelValue' => null,
    'valueFormat' => '',
    'format' => '',
    'inputFormats' => [],
    'picker' => 'date',
    'disabledDate' => null,
    'showTime' => false,
    'allowClear' => true,
    'placeholder' => '',
    'presets' => [],
    'disabled' => false,
    'size' => 'base',
    'status' => '',
    'name' => '',
    'value' => null,
    'disabledDates' => [],
    'min' => null,
    'max' => null,
])
@php
    use IspaTech\Element\Blade\Pickers;
    use IspaTech\Element\Blade\Support;

    $picker = in_array($picker, ['date', 'week', 'month', 'quarter', 'year'], true) ? $picker : 'date';
    $time = Pickers::timeConfig($showTime, $picker);
    $display = Pickers::displayFormat($picker, (string) $format, $time);
    $postFormat = Pickers::valueFormat((string) $valueFormat, $time);
    $s = Support::controlSize((string) $size);
    $disabled = Pickers::on($disabled);
    $allowClear = Pickers::on($allowClear);
    $field = Support::field($name, $modelValue ?? $value);
    $current = Pickers::text($field['value'], $postFormat, $display);
    $state = (string) $status !== '' ? (string) $status : ($field['invalid'] ? 'error' : '');
    $tone = $disabled ? Support::FIELD_TONE['default'] : (Support::FIELD_TONE[$state] ?? Support::FIELD_TONE['default']);
    $choices = Pickers::presets($presets, $postFormat);
    $id = Support::id('date-picker');
    $panelId = $id.'-panel';
    $describedby = collect([$attributes->get('aria-describedby'), $field['describedby']])->filter()->implode(' ') ?: null;
    $pageClass = (string) $attributes->get('class', '');
    $isRoot = fn ($v, $k) => $k === 'class' || $k === 'style' || str_starts_with((string) $k, 'x-') || str_starts_with((string) $k, '@');
    $config = json_encode([
        'time' => $time,
        'presets' => array_map(fn ($p) => ['value' => $p['value']], $choices),
        'range' => false,
        'picker' => $picker,
        'format' => $display,
        'inputFormats' => array_values(array_map('strval', (array) $inputFormats)),
        'valueFormat' => $postFormat,
        'disabledDates' => Pickers::disabledDates($disabledDates),
        'min' => Pickers::bound($min),
        'max' => Pickers::bound($max),
        'value' => $current['value'] !== '' ? $current['value'] : null,
        'disabled' => $disabled,
        'allowClear' => $allowClear,
    ], JSON_UNESCAPED_UNICODE);
@endphp
<span {{ $attributes->filter($isRoot)->class(['i-picker group/picker relative inline-flex min-w-0 max-w-full items-center align-middle', Pickers::ROOT, Support::CONTROL_HEIGHT[$s], Support::FIELD_TEXT[$s], Pickers::width($pageClass, 'w-48')])->merge(['x-data' => "ispaDatePicker({$config})", 'x-modelable' => 'model']) }} data-size="{{ $s }}">
    <span class="flex {{ Pickers::FIELD_NOTED[$s] }} min-w-0 flex-1 items-center gap-1 {{ Support::FIELD_BOX }} {{ Support::FIELD_RADIUS[$s] }} {{ Pickers::PADDING[$s] }} {{ $tone }} {{ $disabled ? Support::FIELD_DISABLED : Pickers::FIELD_INVALID }}" data-part="field" data-focus-ring @if ($disabled) aria-disabled="true" @endif>
        <input {{ $attributes->filter(fn ($v, $k) => ! $isRoot($v, $k))->class(['h-full min-w-0 flex-1 bg-transparent p-0 text-inherit outline-none placeholder:text-ink-faint disabled:cursor-not-allowed', Support::NATIVE_CONTROL_RESET])->merge(array_filter([
            'id' => $id,
            'type' => 'text',
            'name' => $name ?: null,
            'value' => $current['text'],
            'placeholder' => (string) $placeholder !== '' ? (string) $placeholder : __('ispa-element::element.datepicker.placeholder'),
            'disabled' => $disabled,
            'autocomplete' => 'off',
            'aria-invalid' => $state === 'error' ? 'true' : null,
            'aria-describedby' => $describedby,
            'data-part' => 'input',
        ], fn ($v) => $v !== null && $v !== false)) }} />
        {!! Pickers::partial('suffix', ['canClear' => $allowClear && ! $disabled, 'icon' => 'calendar', 'suffix' => $suffixIcon ?? null, 'clearLabel' => __('ispa-element::element.datepicker.clear')]) !!}
    </span>
    {!! Pickers::partial('error', ['id' => $id, 'kind' => 'datepicker']) !!}
    {!! Pickers::partial('calendar', ['panelId' => $panelId, 'presets' => $choices, 'time' => $time !== null, 'today' => $picker === 'date']) !!}
</span>
