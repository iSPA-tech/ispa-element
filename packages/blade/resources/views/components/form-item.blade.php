{{--
  What it does: One field of a form - the label, the control, its validation message and an extra line.
  How to use it: props name, label, required, help, extra, validate-status, label-col, wrapper-col, colon, label-spacing, html-for, no-style; slots default, label, help, extra.
  The message is the first error the server put in the error bag for `name`. It sits in an element with
  `id="{{ Support::errorId($name) }}"` and `role="alert"`; the controls inside carry the same name and point at that id with
  `aria-describedby` and `aria-invalid` themselves (an item cannot change a child that is already rendered).
  Label: with `html-for`, or when the slot holds an input, select, textarea or unnamed switch with an id, the label is a `<label for>` for that id. Without either the label is a
  `<span>` with a generated id and the control group is `role="group"` with `aria-labelledby` pointing at it: it works with no
  JavaScript and with no id agreement between the item and its control. Clicking such a label does not focus the control.
  `data-field` on the root holds the dot name: the error summary of the form finds the control through it.
  `help` replaces the message; `validate-status` replaces the status the error bag gives. `label-col` and `wrapper-col`
  ({span, offset} out of 24, optional class) apply in the horizontal layout, as do the form's (`@aware`).
  Footprint: fluid, height 62px vertical (22px label, 8px gap, 32px control), 32px horizontal; 24px bottom margin, which the message takes when there is one.
  Not supported: rules, validateFirst, validateTrigger (client-side validation).
  Vue twin: i-form-item.
--}}
@aware(['layout' => 'horizontal', 'labelCol' => null, 'wrapperCol' => null, 'labelAlign' => 'right', 'colon' => true, 'labelSpacing' => 'default'])
@props([
    'name' => null,
    'label' => null,
    'required' => false,
    'help' => null,
    'extra' => null,
    'validateStatus' => null,
    'labelCol' => null,
    'wrapperCol' => null,
    'colon' => true,
    'labelSpacing' => 'default',
    'htmlFor' => null,
    'noStyle' => false,
    'layout' => 'horizontal',
    'labelAlign' => 'right',
])
@php
    $field = is_array($name) ? implode('.', $name) : ($name === null || $name === '' ? null : (string) $name);
    $message = $field !== null ? (string) \IspaTech\Element\Blade\Support::errors()->first(\IspaTech\Element\Blade\Support::dotName($field)) : '';
    if ($field !== null) {
        \IspaTech\Element\Blade\Support::noteField($field, trim((string) ($label ?? '')));
    }
    $status = $validateStatus ?: ($message !== '' ? 'error' : '');
    // A slot stays what it is, so its markup is not escaped.
    $helpText = $help !== null && (string) $help !== '' ? $help : $message;
    $withHelp = (string) $helpText !== '';
    $vertical = $layout === 'vertical';
    $inline = $layout === 'inline';
    $labelId = \IspaTech\Element\Blade\Support::id('label');
    // The label points at `html-for`, or else at the id of the first input, select or textarea in the slot (the controls
    // always write one) or of a switch that has no name of its own, so a label and its control agree without the page repeating an id.
    $controlId = filled($htmlFor) ? (string) $htmlFor : (preg_match('/<(?:(?:input|select|textarea)\b|button\b(?=[^>]*\srole="switch")(?![^>]*\saria-labelledby=))(?:[^>]*?\s)?id="([^"]+)"/i', (string) $slot, $found) ? $found[1] : null);
    $messageId = $field !== null && $message !== '' ? \IspaTech\Element\Blade\Support::errorId($field) : null;
    $hasLabel = (string) ($label ?? '') !== '';
    $hasExtra = (string) ($extra ?? '') !== '';
    $spacing = ['default' => 'pb-2', 'tight' => 'pb-1', 'none' => 'pb-0'][$labelSpacing] ?? 'pb-2';
    $tone = ['error' => 'text-danger dark:text-danger-ink', 'warning' => 'text-warning dark:text-warning-ink', 'success' => 'text-success dark:text-success-ink'][$status] ?? 'text-ink-faint';
    $showColon = ! $vertical && $colon;
    // A column is {span, offset, class}: span and offset out of 24 become a width and a start margin.
    $column = function (?array $col, bool $rest): array {
        $style = [];
        if (isset($col['span']) && is_numeric($col['span'])) {
            $percent = ($col['span'] / 24) * 100;
            $style[] = "flex:0 0 {$percent}%;max-width:{$percent}%";
        } elseif ($rest) {
            $style[] = 'flex:1 1 auto;min-width:0';
        }
        if (isset($col['offset']) && is_numeric($col['offset'])) {
            $style[] = 'margin-inline-start:'.(($col['offset'] / 24) * 100).'%';
        }

        return [implode(';', $style), (string) ($col['class'] ?? '')];
    };
    [$labelStyle, $labelClass] = $vertical ? ['', ''] : $column($labelCol, false);
    [$controlStyle, $controlClass] = $vertical ? ['', ''] : $column($wrapperCol, true);
@endphp
@if ($noStyle)
    {{ $slot }}
@else
    <div {{ $attributes->class(['i-form-item align-top', 'me-4 mb-0 flex-none flex-wrap' => $inline, '[:where(&)]:mb-0' => ! $inline && $withHelp, '[:where(:not([class*=space-y-])>&:not(:last-child))]:mb-6 [:where(:not(.i-box)>&:last-child)]:mb-6' => ! $inline && ! $withHelp])->merge(['data-status' => $status ?: null, 'data-field' => \IspaTech\Element\Blade\Support::dotName($field)]) }}>
        <div class="flex {{ $vertical ? 'flex-col' : 'flex-row flex-wrap' }}" data-part="row">
            @if ($hasLabel)
                <div
                    data-part="label-col"
                    @if ($labelStyle !== '') style="{{ $labelStyle }}" @endif
                    @class([
                        $vertical ? $spacing.' text-start leading-[22px] whitespace-normal' : 'grow-0 overflow-hidden align-middle whitespace-nowrap',
                        $labelClass,
                        'text-start' => ! $vertical && $labelAlign === 'left',
                        'text-end' => ! $vertical && $labelAlign !== 'left',
                    ])
                >
                    <{{ $controlId ? 'label' : 'span' }}
                        @if ($controlId) for="{{ $controlId }}" @else id="{{ $labelId }}" @endif
                        data-part="label"
                        class="relative max-w-full items-center text-sm text-ink/88 {{ $vertical ? 'flex h-[22px]' : 'inline-flex h-8' }}"
                    >
                        @if ($required)
                            <span aria-hidden="true" class="me-1 inline-block font-[SimSun,sans-serif] text-sm leading-none text-danger dark:text-danger-ink" data-part="required">*</span>
                        @endif
                        {{ $label }}
                        @if (! $vertical)
                            <span aria-hidden="true" class="relative -top-px ms-0.5 me-2 {{ $showColon ? '' : 'invisible' }}">:</span>
                        @endif
                    </{{ $controlId ? 'label' : 'span' }}>
                </div>
            @endif
            <div
                data-part="control"
                @if ($controlStyle !== '') style="{{ $controlStyle }}" @endif
                @if ($hasLabel && ! $controlId) role="group" aria-labelledby="{{ $labelId }}" @endif
                class="flex min-w-0 flex-[1_1_auto] flex-col {{ $controlClass }}"
            >
                <div class="relative flex min-h-8 items-center" data-part="control-input">
                    <div class="max-w-full flex-auto">{{ $slot }}</div>
                </div>
                @if ($withHelp)
                    <div class="min-h-6 pt-1.5 text-xs/4 {{ $tone }}" data-part="help">
                        <div @if ($messageId) id="{{ $messageId }}" @endif @if ($status === 'error') role="alert" @endif>{{ $helpText }}</div>
                    </div>
                @endif
                @if ($hasExtra)
                    <div class="min-h-6 text-sm/[22px] text-ink-faint" data-part="extra">{{ $extra }}</div>
                @endif
            </div>
        </div>
    </div>
@endif
