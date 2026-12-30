{{--
  What it does: Pair of fields that choose a start time and an end time of day, with the columns of the time picker.
  How to use it: props modelValue (a pair), valueFormat, format, use12Hours, hourStep, minuteStep, secondStep, allowClear, placeholder (a pair), separator, allowOvernight, autoSwap, disabled (a flag or a pair), size, status; also name, value; slot suffixIcon; events (Alpine, on the root) change, open-change, ok, text-error.
  Footprint: fluid, min-width 240px by default; a width class on the root changes it, height 24px xs, 28px sm, 32px base, 36px md, 40px lg.
  Needs: Alpine (`ispaTimePicker` with `range`) for the panel; the fields work without it.
  Values are strings in `value-format` (default `HH:mm:ss`): `model-value` is `['08:00:00', '17:30:00']`.
  How it posts. Without JavaScript the two fields are text inputs holding the times in `format`, named `name[0]` and `name[1]`: the server parses them
  with that format (they refill from `old()`, and an error on `name`, `name.0` or `name.1` marks them). With Alpine the visible inputs lose their names and two
  hidden inputs take them, posting the times in `value-format`. OK commits the start and moves to the end; OK on the end commits the pair, and if the end is
  before the start the two swap. `auto-swap` does the same and says "Swapped" after the end; `:auto-swap="false"` refuses such a pair: both times stay in the
  fields, the end is marked with the reason, OK is off, and the script posts neither end (the hidden inputs are disabled until the pair is in order). `allow-overnight` keeps the pair and says "Next day"; it wins.
  Without JavaScript the pair is posted as typed, so the server checks the order too.
  `class`, `style` and `x-*` attributes go to the root, every other attribute to the first input.
  The panel has no Vue twin label string for its dialog name: it takes the start time text.
  Text that is not accepted, and half a pair stays in its field, marked, with the reason under it, and the form is not sent: the script takes the hidden
  inputs out of the form until it is right. A choice that OK did not confirm yet is taken when the form is sent and when the person goes on to another control. The event
  `text-error` gives the reason, and an empty string when it is over.
  Vue twin: i-time-range-picker.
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
    'placeholder' => [],
    'separator' => '',
    'allowOvernight' => false,
    'autoSwap' => null,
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
    $off = array_map(fn ($i) => is_array($disabled) ? Pickers::on($disabled[$i] ?? false) : Pickers::on($disabled), [0, 1]);
    $allDisabled = $off[0] && $off[1];
    $allowClear = Pickers::on($allowClear);
    $base = Support::field($name, $modelValue ?? $value);
    $pair = array_values(is_array($base['value']) ? $base['value'] : []);
    $ends = array_map(fn ($i) => Support::field($name === '' ? null : $name.'['.$i.']', $pair[$i] ?? null), [0, 1]);
    $current = array_map(fn ($i) => Pickers::text($ends[$i]['value'], $postFormat, $display), [0, 1]);
    $invalid = [$base['invalid'] || $ends[0]['invalid'], $base['invalid'] || $ends[1]['invalid']];
    $state = (string) $status !== '' ? (string) $status : (($invalid[0] || $invalid[1]) ? 'error' : '');
    $tone = $allDisabled ? Support::FIELD_TONE['default'] : (Support::FIELD_TONE[$state] ?? Support::FIELD_TONE['default']);
    $id = Support::id('time-range-picker');
    $panelId = $id.'-panel';
    $places = array_values(is_array($placeholder) ? $placeholder : []);
    $hint = fn ($i) => filled($places[$i] ?? null) && is_scalar($places[$i]) ? (string) $places[$i] : ($i === 0 ? __('ispa-element::element.timepicker.start') : __('ispa-element::element.timepicker.end'));
    $pageClass = (string) $attributes->get('class', '');
    $isRoot = fn ($v, $k) => $k === 'class' || $k === 'style' || str_starts_with((string) $k, 'x-') || str_starts_with((string) $k, '@');
    $describe = fn ($i) => collect([$i === 0 ? $attributes->get('aria-describedby') : null, $ends[$i]['describedby'] ?? null, $base['describedby']])->filter()->unique()->implode(' ') ?: null;
    $hasValue = $current[0]['value'] !== '' || $current[1]['value'] !== '';
    $overnight = Pickers::on($allowOvernight);
    // Null: the two swap without a word, as they did before the prop came.
    $swap = $autoSwap === null ? null : Pickers::on($autoSwap);
    $refuses = ! $overnight && $swap === false;
    // `HH:mm:ss` and every other 24 hour format compare as text; the seconds of the day do for all of them.
    $clock = fn (string $value) => $value === '' ? null : Pickers::text($value, $postFormat, 'HH:mm:ss')['text'];
    [$from, $to] = [$clock($current[0]['value']), $clock($current[1]['value'])];
    $reversed = $from !== null && $to !== null && $from > $to;
    $refused = $refuses && $reversed;
    $hintText = $overnight && $reversed ? __('ispa-element::element.timepicker.next_day') : '';
    $hintOn = 'shrink-0 text-xs whitespace-nowrap text-ink-muted';
    $order = array_filter(['allowOvernight' => $overnight ?: null, 'autoSwap' => $swap], fn ($v) => $v !== null);
    $config = json_encode($order + [
        'range' => true,
        'format' => $display,
        'valueFormat' => $postFormat,
        'use12Hours' => Pickers::on($use12Hours),
        'hourStep' => max(1, (int) $hourStep),
        'minuteStep' => max(1, (int) $minuteStep),
        'secondStep' => max(1, (int) $secondStep),
        'value' => $hasValue ? [$current[0]['value'] ?: null, $current[1]['value'] ?: null] : null,
        'disabled' => $off,
        'allowClear' => $allowClear,
    ], JSON_UNESCAPED_UNICODE);
    $inputClass = 'h-full min-w-0 flex-1 bg-transparent p-0 text-inherit outline-none placeholder:text-ink-faint disabled:cursor-not-allowed';
@endphp
<span {{ $attributes->filter($isRoot)->class(['i-picker group/picker relative inline-flex min-w-0 max-w-full items-center align-middle', Pickers::ROOT, Support::CONTROL_HEIGHT[$s], Support::FIELD_TEXT[$s], Pickers::width($pageClass, 'w-60')])->merge(['x-data' => "ispaTimePicker({$config})", 'x-modelable' => 'model']) }} data-size="{{ $s }}" @if ($refused) data-noted @endif>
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
                'aria-invalid' => $state === 'error' || ($i === 1 && $refused) ? 'true' : null,
                'aria-describedby' => trim(implode(' ', array_filter([$describe($i), $i === 1 && ($overnight || $swap === true) ? $id.'-hint' : null, $i === 1 && $refuses ? $id.'-error' : null]))) ?: null,
                'data-part' => $i === 0 ? 'start' : 'end',
            ], fn ($v) => $v !== null && $v !== false)) }} />
        @endforeach
        @if ($overnight || $swap === true)
            <span id="{{ $id }}-hint" class="{{ $hintText !== '' ? $hintOn : 'sr-only' }}" aria-live="polite" data-part="hint" data-label-next-day="{{ __('ispa-element::element.timepicker.next_day') }}" data-label-swapped="{{ __('ispa-element::element.timepicker.swapped') }}" data-cls-on="{{ $hintOn }}" data-cls-off="sr-only">{{ $hintText }}</span>
        @endif
        {!! Pickers::partial('suffix', ['canClear' => $allowClear && ! $allDisabled, 'icon' => 'clock', 'suffix' => $suffixIcon ?? null, 'clearLabel' => __('ispa-element::element.timepicker.clear')]) !!}
    </span>
    {!! Pickers::partial('error', ['id' => $id, 'kind' => 'timepicker', 'message' => $refused ? __('ispa-element::element.timepicker.end_before_start') : '']) !!}
    {!! Pickers::partial('time', ['panelId' => $panelId, 'label' => $hint(0), 'now' => false]) !!}
</span>
