{{--
  What it does: Text that turns into a field when the visitor presses its pencil, and is saved with Enter or the Save button.
  How to use it: props modelValue, label, placeholder, maxlength, required, as; slots none; events ispa-editable-text-save (cancelable, detail { value, done }), ispa-editable-text-change (detail { value }) and ispa-editable-text-cancel, raised on the root by the script. A page that saves in the background calls `event.preventDefault()` on the save event and later `detail.done()` or `detail.done('message')`; a page that does not is not waited for. `label` is required. Without JavaScript the text shows and the pencil stays hidden.
  Footprint: fluid, height one line of the text; the field takes the same line with a taller box of at most 40px.
  Vue twin: i-editable-text.
--}}
@props([
    'modelValue' => '',
    'label' => null,
    'placeholder' => '',
    'maxlength' => 0,
    'required' => true,
    'as' => 'span',
])
@php
    throw_if(! is_string($label) || trim($label) === '', \InvalidArgumentException::class, 'editable-text needs a `label`: the name of the field.');
    $id = \IspaTech\Element\Blade\Support::id('editable-text');
    $tag = in_array($as, ['span', 'p', 'div', 'strong', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'], true) ? $as : 'span';
    $text = (string) $modelValue;
    $needed = filter_var($required, FILTER_VALIDATE_BOOLEAN);
    $limit = (int) $maxlength;
    $edit = str_replace('{label}', $label, __('ispa-element::element.editable_text.edit'));
    $config = \IspaTech\Element\Blade\Js::from(['value' => $text, 'required' => $needed, 'placeholder' => (string) $placeholder]);
    $labels = ['required' => __('ispa-element::element.editable_text.required'), 'saving' => __('ispa-element::element.editable_text.saving')];
@endphp
<div {{ $attributes->class('i-editable-text inline-flex max-w-full flex-col gap-1 data-[state=editing]:w-full data-[state=saving]:w-full') }} data-state="display" data-labels="{{ json_encode($labels, JSON_UNESCAPED_UNICODE) }}" x-data="ispaEditableText({{ $config }})" x-bind:data-state="state" x-bind:aria-busy="state === 'saving' ? 'true' : null" {{ \IspaTech\Element\Blade\Support::beside($attributes, ['x-on:keydown.escape' => 'escape($event)']) }}>
    <div class="inline-flex max-w-full items-center gap-1" data-part="display" x-bind:hidden="state !== 'display'">
        <{{ $tag }} class="min-w-0 break-words data-[empty=true]:text-ink-muted" data-empty="{{ $text === '' ? 'true' : 'false' }}" data-part="text" x-bind:data-empty="empty" x-text="shown">{{ $text === '' ? $placeholder : $text }}</{{ $tag }}>
        <button type="button" class="grid size-9 shrink-0 place-items-center rounded-md text-ink-muted hover:bg-surface-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus" aria-label="{{ $edit }}" data-part="edit" hidden x-bind:hidden="false" x-ref="pencil" x-on:click="start()">
            <svg class="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M2.695 14.763l-1.262 3.154a.5.5 0 00.65.65l3.155-1.262a4 4 0 001.343-.885L17.5 5.5a2.121 2.121 0 00-3-3L3.58 13.42a4 4 0 00-.885 1.343z" /></svg>
        </button>
    </div>
    <div class="flex w-full items-center gap-1" data-part="editor" hidden x-bind:hidden="state === 'display'">
        <input type="text" class="min-h-9 w-0 min-w-0 flex-1 rounded-md bg-surface px-2 text-ink inset-ring inset-ring-border-strong focus-visible:outline-2 focus-visible:outline-focus read-only:bg-surface-sunken aria-invalid:inset-ring-danger" aria-label="{{ $label }}" @if ($placeholder !== '') placeholder="{{ $placeholder }}" @endif @if ($limit > 0) maxlength="{{ $limit }}" @endif data-part="input" x-ref="field" x-model="draft" x-bind:readonly="state === 'saving'" x-bind:aria-invalid="error ? 'true' : null" x-bind:aria-describedby="error ? '{{ $id }}-error' : null" x-on:keydown.enter.prevent="enter($event)" x-on:focusout="onFocusout($event)" />
        <button type="button" class="grid size-9 shrink-0 place-items-center rounded-md bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus aria-disabled:cursor-default aria-disabled:hover:bg-primary" aria-label="{{ __('ispa-element::element.editable_text.save') }}" data-part="save" x-bind:aria-disabled="state === 'saving' ? 'true' : null" x-on:mousedown.prevent x-on:click="commit()">
            <svg class="size-4 animate-spin motion-reduce:animate-none" viewBox="0 0 20 20" fill="none" aria-hidden="true" hidden x-bind:hidden="state !== 'saving'"><circle cx="10" cy="10" r="7" stroke="currentColor" stroke-opacity=".25" stroke-width="2" /><path d="M17 10a7 7 0 00-7-7" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
            <svg class="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" x-bind:hidden="state === 'saving'"><path fill-rule="evenodd" clip-rule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" /></svg>
        </button>
        <button type="button" class="grid size-9 shrink-0 place-items-center rounded-md text-ink-muted hover:bg-surface-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus aria-disabled:cursor-default aria-disabled:opacity-60" aria-label="{{ __('ispa-element::element.editable_text.cancel') }}" data-part="cancel" x-bind:aria-disabled="state === 'saving' ? 'true' : null" x-on:mousedown.prevent x-on:click="cancel()">
            <svg class="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" /></svg>
        </button>
    </div>
    <p id="{{ $id }}-error" class="text-sm text-danger-ink" role="alert" data-part="error" hidden x-bind:hidden="! error || state !== 'editing'" x-text="error"></p>
    <span class="sr-only" role="status" data-part="saving" x-text="status"></span>
</div>
