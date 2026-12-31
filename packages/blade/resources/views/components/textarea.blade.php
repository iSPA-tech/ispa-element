{{--
  What it does: Multi-line text field that can grow with its text and show a character count.
  How to use it: props modelValue, defaultValue, name, value, rows, autoSize, placeholder, disabled, readonly, maxlength, showCount, status; slots none.
  `autoSize` is true or ['minRows' => 2, 'maxRows' => 5]. The browser grows the field (`field-sizing`), so it works
  without JavaScript. `class` and `style` go to the root; every other attribute goes to the textarea. The field posts
  under `name`, refills from `old()` and shows the error state of its name. Alpine keeps the live count.
  Vue twin: i-textarea.
--}}
@props([
    'modelValue' => null,
    'defaultValue' => null,
    'name' => '',
    'value' => null,
    'rows' => 2,
    'autoSize' => false,
    'placeholder' => '',
    'disabled' => false,
    'readonly' => false,
    'maxlength' => null,
    'showCount' => false,
    'status' => '',
])
@php
    use IspaTech\Element\Blade\Support;

    $field = Support::field($name, $modelValue ?? $defaultValue ?? $value);
    $text = is_scalar($field['value']) ? (string) $field['value'] : '';
    $state = $status ?: ($field['invalid'] ? 'error' : '');
    $tone = $disabled ? Support::FIELD_TONE['default'] : (Support::FIELD_TONE[$state] ?? Support::FIELD_TONE['default']);
    $limit = ($maxlength === null || $maxlength === '') ? null : $maxlength;
    $count = (function_exists('grapheme_strlen') ? grapheme_strlen($text) : mb_strlen($text)).($limit === null ? '' : " / {$limit}");
    $bounds = is_array($autoSize) ? $autoSize : [];
    // A row is 22px and the field has 10px of padding: the bounds of an auto-sized field in pixels.
    $sizing = $autoSize ? collect([
        ! empty($bounds['minRows']) ? 'min-height: calc('.(int) $bounds['minRows'].' * 22px + 10px)' : null,
        ! empty($bounds['maxRows']) ? 'max-height: calc('.(int) $bounds['maxRows'].' * 22px + 10px)' : null,
    ])->filter()->push('overflow-y: auto')->implode('; ') : null;
    $width = preg_match('/(?:^|\s)!?(?:[\w-]+:)*(?:w-|size-|flex-|grow|basis-)/', (string) $attributes->get('class')) ? '' : 'w-full';
    $id = Support::id('textarea');
    $describedby = collect([$attributes->get('aria-describedby'), $field['describedby']])->filter()->implode(' ') ?: null;
    // HTML drops a line break right after the opening tag, so a text that starts with one gets one more (in the markup below).
    $alpine = Support::beside($attributes, ['x-on:input' => $showCount ? 'text = $event.target.value' : null])->getAttributes();
    // The text that is in the field: a browser that opens the page again puts it back and sends no event.
    $data = '{ init() { this.read(); this.$nextTick(() => this.read()) }, read() { this.text = this.$root.querySelector(\'textarea\').value }, text: \'\', limit: '.\Illuminate\Support\Js::from($limit).','
        .' count() { const n = typeof Intl.Segmenter === \'function\' ? [...new Intl.Segmenter(undefined, { granularity: \'grapheme\' }).segment(this.text)].length : [...this.text].length; return this.limit === null ? String(n) : n + \' / \' + this.limit } }';
@endphp
<span {{ $attributes->only(['class', 'style'])->class(['i-textarea relative block min-w-0 text-sm', $width])->merge($showCount ? ['x-data' => $data, 'x-on:reset.document' => 'setTimeout(() => read())', 'x-on:pageshow.window' => 'setTimeout(() => read())'] : []) }}>
    <span class="block rounded-lg {{ Support::FIELD_BOX }} {{ $tone }} {{ $disabled ? Support::FIELD_DISABLED : '' }}" data-part="field" data-focus-ring>
        <textarea {{ $attributes->except(['class', 'style'])->class(['block w-full min-w-0 bg-transparent px-[11px] py-[5px] leading-[22px] text-inherit outline-none placeholder:text-ink-faint disabled:cursor-not-allowed', Support::NATIVE_CONTROL_RESET, $autoSize ? 'field-sizing-content resize-none' : 'resize-y'])->merge(array_filter([
            'id' => $id,
            'name' => $name ?: null,
            'rows' => $autoSize ? (int) ($bounds['minRows'] ?? 1) ?: 1 : $rows,
            'style' => $sizing,
            'placeholder' => $placeholder ?: null,
            'disabled' => $disabled,
            'readonly' => $readonly,
            'maxlength' => $limit,
            'aria-invalid' => $state === 'error' ? 'true' : null,
            'aria-describedby' => $describedby,
        ], fn ($v) => $v !== null && $v !== false) + $alpine) }}>{{ preg_match('/^[\r\n]/', $text) ? "\n" : '' }}{{ $text }}</textarea>
    </span>
    @if ($showCount)
        <span class="mt-0.5 block text-right text-xs text-ink-faint tabular-nums" data-part="count" x-text="count()">{{ $count }}</span>
    @endif
</span>
