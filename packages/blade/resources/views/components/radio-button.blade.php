{{--
  What it does: One choice of a radio group, drawn as a segment of a joined row of buttons.
  How to use it: props value, disabled, name, modelValue; slots default.
  A native radio, visually hidden, in a label that looks like a button. In a `radio-group` it reads the group's `name`,
  `disabled`, `modelValue`, `size` and `buttonStyle`. `class` and `style` go to the label; every other attribute goes to the input.
  Vue twin: i-radio-button.
--}}
@aware(['name' => '', 'disabled' => false, 'modelValue' => null, 'size' => 'base', 'buttonStyle' => 'outline'])
@props([
    'value' => null,
    'disabled' => false,
    'name' => '',
    'modelValue' => null,
    // From the group: declared so they are not written onto the input as attributes.
    'size' => 'base',
    'buttonStyle' => 'outline',
])
@php
    use IspaTech\Element\Blade\Support;

    $str = fn ($v) => is_bool($v) ? ($v ? 'true' : 'false') : (string) $v;
    $s = Support::controlSize((string) ($size ?? 'base'));
    $isChecked = $modelValue !== null && $value !== null && $str($modelValue) === $str($value);
    if ($name !== '' && $value !== null && request()->hasSession()) {
        $missing = new \stdClass;
        $old = Support::old(Support::dotName($name), $missing);
        if ($old !== $missing && ! is_array($old)) {
            $isChecked = $str($old) === $str($value);
        }
    }
    $padding = ['xs' => 'px-2', 'sm' => 'px-2.5', 'base' => 'px-[15px]', 'md' => 'px-4', 'lg' => 'px-4'];
    $tone = match (true) {
        $disabled && $isChecked => 'bg-surface-sunken text-ink-muted inset-ring-border-strong forced-colors:forced-color-adjust-none forced-colors:border-[GrayText] forced-colors:bg-[GrayText] forced-colors:text-[Canvas]',
        $disabled => 'bg-surface-sunken text-ink-faint inset-ring-border-strong forced-colors:border-[GrayText] forced-colors:text-[GrayText]',
        ! $isChecked => 'bg-surface text-ink inset-ring-border-strong hover:text-primary-ink',
        // Solid fills the chosen segment; outline (the default) colours its edge and text. The chosen one sits on top,
        // so its edge is whole where the segments overlap by a pixel.
        ($buttonStyle ?? 'outline') === 'solid' => 'z-10 bg-primary text-on-primary inset-ring-primary forced-colors:forced-color-adjust-none forced-colors:border-[Highlight] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]',
        default => 'z-10 bg-surface text-primary-ink inset-ring-primary forced-colors:forced-color-adjust-none forced-colors:border-[Highlight] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]',
    };
@endphp
<label {{ $attributes->only(['class', 'style'])->class(['i-radio-button relative -ml-px inline-flex shrink-0 items-center justify-center whitespace-nowrap inset-ring transition-colors duration-fast ease-standard first:ml-0 first:rounded-l-lg last:rounded-r-lg has-[:focus-visible]:z-20 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus motion-reduce:transition-none forced-colors:border forced-colors:has-[:focus-visible]:outline-[CanvasText]', Support::CONTROL_HEIGHT[$s], Support::FIELD_TEXT[$s], $padding[$s], $tone, $disabled ? 'cursor-not-allowed' : 'cursor-pointer']) }} data-part="button" data-focus-ring>
    <input {{ $attributes->except(['class', 'style'])->class('sr-only')->merge(array_filter([
        'type' => 'radio',
        'name' => $name ?: null,
        'value' => $value === null ? null : $str($value),
        'checked' => $isChecked,
        'disabled' => $disabled,
        'data-radio-value' => $name !== '' ? '' : null,
    ], fn ($v) => $v !== null && $v !== false)) }} />
    {{ $slot }}
</label>
