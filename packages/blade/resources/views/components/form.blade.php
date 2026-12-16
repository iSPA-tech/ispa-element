{{--
  What it does: A form that posts to the Laravel server, which validates it; its form items show the error bag. Layouts: horizontal, vertical and inline.
  How to use it: props action, method (get, post, put, patch, delete), enctype, novalidate, layout, label-col, wrapper-col, label-align, colon, label-spacing, disabled; slots default.
  A non-GET form carries the CSRF token; put, patch and delete are sent as POST with a `_method` field.
  The layout, columns, label alignment, colon and label spacing reach the form items inside through `@aware`.
  Footprint: fluid, height the items; inline puts them in a wrapping row.
  Not supported: model, rules, validateTrigger, name, the submit/finish events and the validate methods (they need a client-side validator; the server validates).
  Vue twin: i-form.
--}}
@props([
    'action' => null,
    'method' => 'get',
    'enctype' => null,
    'novalidate' => false,
    'layout' => 'horizontal',
    'labelCol' => null,
    'wrapperCol' => null,
    'labelAlign' => 'right',
    'colon' => true,
    'labelSpacing' => 'default',
    'disabled' => false,
])
@php
    $verb = strtolower((string) $method);
    $spoof = in_array($verb, ['put', 'patch', 'delete'], true) ? strtoupper($verb) : null;
@endphp
<form
    {{ $attributes->class(['i-form [:where(&)]:text-sm/[1.5714285714285714] [:where(&)]:text-ink', 'flex flex-wrap' => $layout === 'inline']) }}
    method="{{ $verb === 'get' ? 'get' : 'post' }}"
    @if ($action !== null) action="{{ $action }}" @endif
    @if ($enctype) enctype="{{ $enctype }}" @endif
    @if ($novalidate) novalidate @endif
>
    @if ($verb !== 'get')
        @csrf
    @endif
    @if ($spoof)
        @method($spoof)
    @endif
    {{-- `display: contents` keeps the layout; a disabled fieldset disables every native control inside. --}}
    <fieldset class="contents" @disabled($disabled)>{{ $slot }}</fieldset>
</form>
