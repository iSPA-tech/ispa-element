{{--
  What it does: Single-line text field with an optional clear button, character count, password toggle, search button, and text attached before or after it.
  How to use it: props modelValue, defaultValue, name, value, type, size, placeholder, disabled, readonly, maxlength, allowClear, showCount, visibilityToggle, addonBefore, addonAfter, status, suggest, suggestDomains; slots prefix, suffix, addonBefore, addonAfter.
  `class` and `style` go to the root; every other attribute goes to the input. The field posts under `name` with no
  JavaScript, refills from `old()` and shows the error state of its name. Alpine (inline `x-data`, only when a live
  part is on) keeps the count, the clear button and the password toggle; the search button is a submit button and
  fires a `search` event with the text. The clear and password buttons wait for Alpine, because they do nothing without it.
  With `type="email"` and `suggest`, a line under the field offers the nearest known mail domain after the field loses the focus
  (`ispaEmailSuggest`; `suggest-domains` replaces the list). It is empty and hidden until Alpine writes it, never an error.
  Vue twin: i-input.
--}}
@props([
    'modelValue' => null,
    'defaultValue' => null,
    'name' => '',
    'value' => null,
    'type' => 'text',
    'size' => 'base',
    'placeholder' => '',
    'disabled' => false,
    'readonly' => false,
    'maxlength' => null,
    'allowClear' => false,
    'showCount' => false,
    'visibilityToggle' => true,
    'addonBefore' => '',
    'addonAfter' => '',
    'status' => '',
    'suggest' => false,
    'suggestDomains' => null,
])
@php
    use IspaTech\Element\Blade\Support;

    $s = Support::controlSize($size);
    $field = Support::field($name, $modelValue ?? $defaultValue ?? $value);
    $text = is_scalar($field['value']) ? (string) $field['value'] : '';
    $isPassword = $type === 'password';
    $isSearch = $type === 'search';
    // A search field is a text field with a button: the native search type adds a clear button of its own.
    $nativeType = $isSearch ? 'text' : $type;
    $state = $status ?: ($field['invalid'] ? 'error' : '');
    $tone = $disabled ? Support::FIELD_TONE['default'] : (Support::FIELD_TONE[$state] ?? Support::FIELD_TONE['default']);
    $before = $addonBefore ?? '';
    $after = $addonAfter ?? '';
    $hasBefore = filled($before);
    $hasAfter = filled($after) || $isSearch;
    $hasPrefix = isset($prefix) && filled($prefix);
    $hasSuffix = isset($suffix) && filled($suffix);
    $canClear = $allowClear && ! $disabled && ! $readonly;
    $hasToggle = $isPassword && $visibilityToggle;
    $limit = ($maxlength === null || $maxlength === '') ? null : $maxlength;
    $count = (function_exists('grapheme_strlen') ? grapheme_strlen($text) : mb_strlen($text)).($limit === null ? '' : " / {$limit}");
    $live = $canClear || $showCount || $hasToggle || $isSearch;
    $suggesting = $suggest && $type === 'email';
    $radius = Support::FIELD_RADIUS[$s];
    $radius = match (true) {
        $hasBefore && $hasAfter => 'rounded-none',
        $hasBefore => "{$radius} rounded-l-none",
        $hasAfter => "{$radius} rounded-r-none",
        default => $radius,
    };
    // A width the page sets on the root replaces the full-width default: two width utilities do not resolve by order.
    $width = preg_match('/(?:^|\s)!?(?:[\w-]+:)*(?:w-|size-|flex-|grow|basis-)/', (string) $attributes->get('class')) ? '' : 'w-full';
    $addon = 'flex shrink-0 items-center bg-surface-sunken text-ink-muted inset-ring inset-ring-border-strong forced-colors:border forced-colors:border-[CanvasText]';
    $id = Support::id('input');
    $describedby = collect([$attributes->get('aria-describedby'), $field['describedby']])->filter()->implode(' ') ?: null;

    // The live parts: the text for the count and the clear button, and the password toggle that keeps the caret.
    // `read` takes the text that is in the field: a browser that opens the page again puts it back and sends no event.
    // It stands in the markup once, as the value of the field: a password is not written into another attribute.
    $data = '{ init() { this.read(); this.$nextTick(() => this.read()) }, read() { this.text = this.$root.querySelector(\'[x-ref=input]\').value }, text: \'\', search: '.($isSearch ? 'true' : 'false').', limit: '.\Illuminate\Support\Js::from($limit).', visible: false,'
        .' count() { const n = typeof Intl.Segmenter === \'function\' ? [...new Intl.Segmenter(undefined, { granularity: \'grapheme\' }).segment(this.text)].length : [...this.text].length; return this.limit === null ? String(n) : n + \' / \' + this.limit },'
        .' toggle(input, button) { if (document.activeElement === button) { this.visible = !this.visible; return } const from = input.selectionStart, to = input.selectionEnd; this.visible = !this.visible; this.$nextTick(() => { input.focus(); if (from !== null && to !== null) input.setSelectionRange(from, to) }) },'
        .' send(input, text) { input.dispatchEvent(new CustomEvent(\'search\', { detail: text, bubbles: true })) },'
        .' clear(input) { input.value = \'\'; input.dispatchEvent(new Event(\'input\', { bubbles: true })); if (this.search) this.send(input, \'\'); input.focus() } }';
    // What the field takes from Alpine: its text for the count and the clear button, the type for the toggle, Enter for search.
    $alpine = array_filter([
        'x-ref' => $live ? 'input' : null,
        ':type' => $live && $isPassword ? "visible ? 'text' : 'password'" : null,
    ]) + Support::beside($attributes, [
        'x-on:input' => $live ? 'text = $event.target.value' : null,
        'x-on:keydown.enter' => $isSearch ? '$event.isComposing || $event.keyCode === 229 || send($el, text)' : null,
    ])->getAttributes();
@endphp
<span {{ $attributes->only(['class', 'style'])->class(['i-input inline-flex min-w-0 items-stretch align-middle', $suggesting ? Support::SUGGEST_ROW[$s] : Support::CONTROL_HEIGHT[$s], Support::FIELD_TEXT[$s], $width])->merge($live ? ['x-data' => $data, 'x-on:reset.document' => 'setTimeout(() => read())', 'x-on:pageshow.window' => 'setTimeout(() => read())'] : []) }} data-size="{{ $s }}">
    @if ($hasBefore)
        <span class="-mr-px rounded-l-lg {{ $addon }} {{ Support::FIELD_PADDING[$s] }}" data-part="addon-before">{{ $before }}</span>
    @endif
    <span class="relative flex min-w-0 flex-1 items-center gap-1.5 {{ Support::FIELD_BOX }} {{ Support::FIELD_PADDING[$s] }} {{ $radius }} {{ $tone }} {{ $disabled ? Support::FIELD_DISABLED : '' }}" data-part="field" data-focus-ring>
        @if ($hasPrefix)
            <span class="flex shrink-0 items-center text-ink-muted" data-part="prefix">{{ $prefix }}</span>
        @endif
        <input {{ $attributes->except(['class', 'style'])->class(['h-full min-w-0 flex-1 bg-transparent p-0 text-inherit outline-none placeholder:text-ink-faint disabled:cursor-not-allowed', Support::NATIVE_CONTROL_RESET])->merge(array_filter([
            'id' => $id,
            'type' => $nativeType,
            'name' => $name ?: null,
            'value' => $text,
            'placeholder' => $placeholder ?: null,
            'disabled' => $disabled,
            'readonly' => $readonly,
            'maxlength' => $limit,
            'aria-invalid' => $state === 'error' ? 'true' : null,
            'aria-describedby' => $describedby,
        ], fn ($v) => $v !== null && $v !== false) + $alpine) }} />
        {{-- Not a tab stop: Tab goes from field to field. The keyboard clears with select-all and delete. --}}
        @if ($canClear)
            <button type="button" tabindex="-1" class="relative flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-faint before:absolute before:-inset-1 hover:text-ink-muted" aria-label="{{ __('ispa-element::element.input.clear') }}" data-part="clear" @if ($text === '') hidden @endif x-bind:hidden="text === ''" x-on:mousedown.prevent x-on:click="clear($refs.input)">
                <svg class="size-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="{{ Support::CLOSE_ICON }}" /></svg>
            </button>
        @endif
        @if ($showCount)
            <span class="shrink-0 text-xs text-ink-faint tabular-nums" data-part="count" x-text="count()">{{ $count }}</span>
        @endif
        @if ($hasSuffix)
            <span class="flex shrink-0 items-center text-ink-muted" data-part="suffix">{{ $suffix }}</span>
        @endif
        @if ($hasToggle)
            <button type="button" class="relative flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-sm text-ink-faint before:absolute before:-inset-1 hover:text-ink-muted focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus disabled:cursor-not-allowed" @disabled($disabled) hidden x-bind:hidden="false" aria-label="{{ __('ispa-element::element.input.show_password') }}" aria-pressed="false" x-bind:aria-pressed="visible ? 'true' : 'false'" data-part="visibility" x-on:mousedown.prevent x-on:click="toggle($refs.input, $el)">
                <svg class="size-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10z" />
                    <circle cx="10" cy="10" r="2.25" />
                    <path x-show="!visible" d="M3.5 3.5l13 13" />
                </svg>
            </button>
        @endif
    </span>
    @if (filled($after))
        <span class="-ml-px rounded-r-lg {{ $addon }} {{ Support::FIELD_PADDING[$s] }}" data-part="addon-after">{{ $after }}</span>
    @elseif ($isSearch)
        {{-- A submit button: the form searches without JavaScript; Alpine also fires `search` with the text. --}}
        <button type="submit" tabindex="-1" class="-ml-px flex aspect-square h-full shrink-0 cursor-pointer items-center justify-center rounded-r-lg bg-surface text-ink-muted inset-ring inset-ring-border-strong hover:text-primary-ink hover:inset-ring-primary disabled:cursor-not-allowed disabled:bg-surface-sunken disabled:text-ink-faint forced-colors:border forced-colors:border-[CanvasText] forced-colors:disabled:border-[GrayText] forced-colors:disabled:text-[GrayText]" @disabled($disabled) aria-label="{{ __('ispa-element::element.input.search') }}" data-part="search" x-on:mousedown.prevent x-on:click="send($refs.input, text)">
            <svg class="size-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true">
                <circle cx="9" cy="9" r="5.25" />
                <path d="M13 13l4 4" />
            </svg>
        </button>
    @endif
    @if ($suggesting)
        {{-- The live region exists before the first suggestion, so a screen reader announces it when it arrives. --}}
        <span class="basis-full" aria-live="polite" aria-atomic="true" data-part="suggestion" data-template="{{ __('ispa-element::element.input.email_suggest') }}" x-data="ispaEmailSuggest({{ \Illuminate\Support\Js::from(['domains' => $suggestDomains === null ? null : array_values(array_map('strval', (array) $suggestDomains))]) }})">
            <span class="block pt-1 text-xs text-ink-muted" data-part="suggestion-text" hidden><span data-part="before"></span><button type="button" class="cursor-pointer rounded-sm font-medium text-primary-ink underline underline-offset-2 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus" data-part="apply"></button><span data-part="after"></span></span>
        </span>
    @endif
</span>
