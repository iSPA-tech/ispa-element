{{--
  What it does: Pair of fields that choose a start day and an end day from one calendar, with typing, presets and an optional time.
  How to use it: props modelValue (a pair), valueFormat, format, inputFormats, picker, showTime, allowClear, placeholder (a pair), separator, presets, disabled (a flag or a pair), size, status; also name, value, disabledDates, min, max; slot suffixIcon; events (Alpine, on the root) change, open-change, ok, text-error.
  Footprint: fluid, min-width 288px by default; a width class on the root changes it, height 24px xs, 28px sm, 32px base, 36px md, 40px lg.
  Needs: Alpine (`ispaDatePicker` with `range`) for the panel; the fields work without it.
  Values are strings in `value-format`, as in date-picker: `model-value` is `['2026-12-01', '2026-12-09']`, a preset value is a pair too.
  How it posts. Without JavaScript the two fields are text inputs holding the dates in `format`, named `name[0]` and `name[1]`: the
  server parses them with that format (they refill from `old()`, and an error on `name`, `name.0` or `name.1` marks them). With Alpine the visible
  inputs lose their names and two hidden inputs take them, posting the dates in `value-format`. Choosing the first day sets the start and moves to
  the end; if the end is before the start the two swap, so the start is never after the end.
  `disabledDate` of the Vue twin is `:disabled-dates` (ISO dates, or `[from, to]` ranges of them) plus `min` and `max`: Blade cannot pass a function.
  `class`, `style` and `x-*` attributes go to the root, every other attribute to the first input.
  Text that is not accepted or that names a blocked day, and half a pair stays in its field, marked, with the reason under it, and the form is not sent: the script takes the hidden
  inputs out of the form until it is right. A choice that OK did not confirm yet is taken when the form is sent and when the person goes on to another control. The event
  `text-error` gives the reason, and an empty string when it is over.
  Vue twin: i-range-picker.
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
    'placeholder' => [],
    'separator' => '',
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
    $off = [0, 1];
    $off = array_map(fn ($i) => is_array($disabled) ? Pickers::on($disabled[$i] ?? false) : Pickers::on($disabled), $off);
    $allDisabled = $off[0] && $off[1];
    $allowClear = Pickers::on($allowClear);
    // The pair from `old('name')` or the model; each end can also come from `name.0` and `name.1`.
    $base = Support::field($name, $modelValue ?? $value);
    $pair = array_values(is_array($base['value']) ? $base['value'] : []);
    $ends = array_map(fn ($i) => Support::field($name === '' ? null : $name.'['.$i.']', $pair[$i] ?? null), [0, 1]);
    $current = array_map(fn ($i) => Pickers::text($ends[$i]['value'], $postFormat, $display), [0, 1]);
    $invalid = [$base['invalid'] || $ends[0]['invalid'], $base['invalid'] || $ends[1]['invalid']];
    $state = (string) $status !== '' ? (string) $status : (($invalid[0] || $invalid[1]) ? 'error' : '');
    $tone = $allDisabled ? Support::FIELD_TONE['default'] : (Support::FIELD_TONE[$state] ?? Support::FIELD_TONE['default']);
    $choices = Pickers::presets($presets, $postFormat);
    $id = Support::id('range-picker');
    $panelId = $id.'-panel';
    $places = array_values(is_array($placeholder) ? $placeholder : []);
    $hint = fn ($i) => filled($places[$i] ?? null) && is_scalar($places[$i]) ? (string) $places[$i] : ($i === 0 ? __('ispa-element::element.rangepicker.start') : __('ispa-element::element.rangepicker.end'));
    $pageClass = (string) $attributes->get('class', '');
    $isRoot = fn ($v, $k) => $k === 'class' || $k === 'style' || str_starts_with((string) $k, 'x-') || str_starts_with((string) $k, '@');
    $describe = fn ($i) => collect([$i === 0 ? $attributes->get('aria-describedby') : null, $ends[$i]['describedby'] ?? null, $base['describedby']])->filter()->unique()->implode(' ') ?: null;
    $hasValue = $current[0]['value'] !== '' || $current[1]['value'] !== '';
    $config = json_encode([
        'time' => $time,
        'presets' => array_map(fn ($p) => ['value' => $p['value']], $choices),
        'range' => true,
        'picker' => $picker,
        'format' => $display,
        'inputFormats' => array_values(array_map('strval', (array) $inputFormats)),
        'valueFormat' => $postFormat,
        'disabledDates' => Pickers::disabledDates($disabledDates),
        'min' => Pickers::bound($min),
        'max' => Pickers::bound($max),
        'value' => $hasValue ? [$current[0]['value'] ?: null, $current[1]['value'] ?: null] : null,
        'disabled' => $off,
        'allowClear' => $allowClear,
    ], JSON_UNESCAPED_UNICODE);
    $inputClass = 'h-full min-w-0 flex-1 bg-transparent p-0 text-inherit outline-none placeholder:text-ink-faint disabled:cursor-not-allowed';
@endphp
<span {{ $attributes->filter($isRoot)->class(['i-picker group/picker relative inline-flex min-w-0 max-w-full items-center align-middle', Pickers::ROOT, Support::CONTROL_HEIGHT[$s], Support::FIELD_TEXT[$s], Pickers::width($pageClass, 'w-72')])->merge(['x-data' => "ispaDatePicker({$config})", 'x-modelable' => 'model']) }} data-size="{{ $s }}">
    <span class="flex {{ Pickers::FIELD_NOTED[$s] }} min-w-0 flex-1 items-center gap-1 {{ Support::FIELD_BOX }} {{ Support::FIELD_RADIUS[$s] }} {{ Pickers::PADDING[$s] }} {{ $tone }} {{ $allDisabled ? Support::FIELD_DISABLED : Pickers::FIELD_INVALID }}" data-part="field" data-focus-ring @if ($allDisabled) aria-disabled="true" @endif>
        @foreach ([0, 1] as $i)
            @if ($i === 1)
                <span class="flex shrink-0 items-center text-ink-faint" aria-hidden="true" data-part="separator">
                    @if ((string) $separator !== '')
                        {{ $separator }}
                    @else
                        <svg class="size-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10h14M12 5l5 5-5 5" /></svg>
                    @endif
                </span>
            @endif
            <input {{ ($i === 0 ? $attributes->filter(fn ($v, $k) => ! $isRoot($v, $k)) : new \Illuminate\View\ComponentAttributeBag)->class([$inputClass, Support::NATIVE_CONTROL_RESET])->merge(array_filter([
                'id' => $id.($i === 0 ? '' : '-end'),
                'type' => 'text',
                'name' => $name !== '' ? "{$name}[{$i}]" : null,
                'value' => $current[$i]['text'],
                'placeholder' => $hint($i),
                'aria-label' => $hint($i),
                'disabled' => $off[$i],
                'autocomplete' => 'off',
                'aria-invalid' => $state === 'error' ? 'true' : null,
                'aria-describedby' => $describe($i),
                'data-part' => $i === 0 ? 'start' : 'end',
            ], fn ($v) => $v !== null && $v !== false)) }} />
        @endforeach
        {!! Pickers::partial('suffix', ['canClear' => $allowClear && ! $allDisabled, 'icon' => 'calendar', 'suffix' => $suffixIcon ?? null, 'clearLabel' => __('ispa-element::element.datepicker.clear')]) !!}
    </span>
    {!! Pickers::partial('error', ['id' => $id, 'kind' => 'datepicker']) !!}
    {!! Pickers::partial('calendar', ['panelId' => $panelId, 'presets' => $choices, 'time' => $time !== null, 'today' => false]) !!}
</span>
