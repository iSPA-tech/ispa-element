{{--
  What it does: A small line that says whether a form or document is saving, saved or failed, with a retry button after a failure.
  How to use it: props state, savedAt, locale; slots none; events ispa-save-status-retry (raised on the root by the script). Give it an `id`: a page script drives it with `window.dispatchEvent(new CustomEvent('ispa-save-status', { detail: { id, state, savedAt } }))`.
  Footprint: fluid, height one line of text; the same in every state, with nothing visible in idle.
  Vue twin: i-save-status.
--}}
@props([
    'state' => 'idle',
    'savedAt' => '',
    'locale' => '',
])
@php
    $state = in_array($state, ['idle', 'saving', 'saved', 'error'], true) ? $state : 'idle';
    $at = $savedAt instanceof \DateTimeInterface ? $savedAt->format(DATE_ATOM) : (string) $savedAt;
    $tag = $locale !== '' ? $locale : str_replace('_', '-', app()->getLocale());
    $config = \IspaTech\Element\Blade\Js::from(['state' => $state, 'savedAt' => $at, 'locale' => $tag]);
    $labels = ['saved' => __('ispa-element::element.save_status.saved'), 'savedAt' => __('ispa-element::element.save_status.saved_at'), 'error' => __('ispa-element::element.save_status.error')];
    $status = match ($state) { 'saved' => $labels['saved'], 'error' => $labels['error'], default => '' };
    $hide = fn (string $s) => $state === $s ? '' : ' style="display: none"';
@endphp
<div {{ $attributes->class('i-save-status inline-flex min-h-6 items-center gap-1.5 text-sm text-ink-muted data-[state=error]:text-danger-ink') }} data-state="{{ $state }}" x-data="ispaSaveStatus({{ $config }})" data-labels="{{ json_encode($labels, JSON_UNESCAPED_UNICODE) }}" x-bind:data-state="state" {{ \IspaTech\Element\Blade\Support::beside($attributes, ['x-on:ispa-save-status.window' => 'update($event.detail)']) }}>
    <svg class="size-4 animate-fade-in" aria-hidden="true" data-part="icon" viewBox="0 0 20 20" fill="none"{!! $hide('saving') !!} x-show="state === 'saving'">
        <g class="origin-center animate-spin motion-reduce:animate-none"><circle cx="10" cy="10" r="7" stroke="currentColor" stroke-opacity=".25" stroke-width="2" /><path d="M17 10a7 7 0 00-7-7" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></g>
    </svg>
    <svg class="size-4 animate-fade-in text-success" aria-hidden="true" data-part="icon" viewBox="0 0 20 20" fill="currentColor"{!! $hide('saved') !!} x-show="state === 'saved'"><path fill-rule="evenodd" clip-rule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" /></svg>
    <svg class="size-4 animate-fade-in" aria-hidden="true" data-part="icon" viewBox="0 0 20 20" fill="currentColor"{!! $hide('error') !!} x-show="state === 'error'"><path fill-rule="evenodd" clip-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z" /></svg>
    <span class="animate-fade-in" aria-hidden="true" data-part="saving"{!! $hide('saving') !!} x-show="state === 'saving'">{{ __('ispa-element::element.save_status.saving') }}</span>
    <span role="status" data-part="status"><span class="animate-fade-in" x-show="statusText !== ''" x-text="statusText"@if ($status === '') style="display: none"@endif>{{ $status }}</span></span>
    <button type="button" class="animate-fade-in -my-1 rounded px-1 py-1 font-medium text-primary-ink underline underline-offset-2 hover:text-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus" data-part="retry"{!! $hide('error') !!} x-show="state === 'error'" x-on:click="retry()">{{ __('ispa-element::element.save_status.retry') }}</button>
</div>
