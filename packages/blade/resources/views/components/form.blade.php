{{--
  What it does: A form that posts to the Laravel server, which validates it; its form items show the error bag. Layouts: horizontal, vertical and inline.
  How to use it: props action, method (get, post, put, patch, delete), enctype, novalidate, layout, label-col, wrapper-col, label-align, colon, label-spacing, disabled, error-summary, send-once, form-key, error-bag; slots default.
  With `error-summary` a box at the top lists every field of the error bag as a link to its control; Alpine (`ispaFormSummary`) focuses its heading on load and shows a closed panel or an inactive tab before it focuses a field.
  A non-GET form carries the CSRF token; put, patch and delete are sent as POST with a `_method` field.
  The layout, columns, label alignment, colon and label spacing reach the form items inside through `@aware`.
  `send-once` stops a second submit while the first one is on its way (a double click, Enter after a click); `send-once="5000"` lets the form be sent again
  after that many milliseconds, for an answer that leaves the page in place (a download). Alpine does it, so without JavaScript the form posts as always. It
  spares the server most duplicates and does not replace a check there (idempotency).
  `form-key` tells forms with the same field names apart (one in each row of a list): it posts the key as `_ispa_form`, and after a refused request only the
  form with that key shows the errors and the old input. A GET form ignores it. The controller must redirect with the input, as `$request->validate()` does. `error-bag` names the bag to
  read, for `validateWithBag('name')`.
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
    'errorSummary' => false,
    'sendOnce' => false,
    'formKey' => null,
    'errorBag' => null,
])
@php
    $verb = strtolower((string) $method);
    $spoof = in_array($verb, ['put', 'patch', 'delete'], true) ? strtoupper($verb) : null;
    // The fields read the same from the open form.
    $scope = \IspaTech\Element\Blade\Support::formScope(['method' => $method, 'formKey' => $formKey, 'errorBag' => $errorBag]);
    // The form items have rendered already (slots render first) and noted their names and labels. Taking them also
    // forgets them, so the next form starts empty.
    $noted = \IspaTech\Element\Blade\Support::takeFields();
    $summary = [];
    if ($errorSummary) {
        $bag = \IspaTech\Element\Blade\Support::errors($scope);
        foreach ($noted as $key => $text) {
            if ($bag->has($key)) {
                $summary[] = ['key' => $key, 'label' => $text !== '' ? $text : $key, 'message' => (string) $bag->first($key)];
            }
        }
    }
    // The markers of the choice controls (see `Choices`) are for old input; a GET form would put them in the address.
    $body = \IspaTech\Element\Blade\Choices::resolveMarkers((string) $slot, $verb !== 'get');
    // The milliseconds after which the form can be sent again, or nothing. 1 and 0 are a flag, as a database gives it.
    $once = match (true) {
        in_array($sendOnce, [false, null, 'false'], true), is_numeric($sendOnce) && (int) $sendOnce <= 0 => null,
        is_numeric($sendOnce) && (int) $sendOnce > 1 => (string) (int) $sendOnce,
        default => '',
    };
    $summaryId = \IspaTech\Element\Blade\Support::id('form-summary');
@endphp
<form
    {{ $attributes->class(['i-form [:where(&)]:text-sm/[1.5714285714285714] [:where(&)]:text-ink', 'flex flex-wrap' => $layout === 'inline']) }}
    method="{{ $verb === 'get' ? 'get' : 'post' }}"
    @if ($action !== null) action="{{ $action }}" @endif
    @if ($enctype) enctype="{{ $enctype }}" @endif
    @if ($novalidate) novalidate @endif
    @if ($once !== null) data-send-once="{{ $once }}" @endif
>
    @if ($verb !== 'get')
        @csrf
        @if ($scope['key'] !== '')
            <input type="hidden" name="{{ \IspaTech\Element\Blade\Support::FORM_KEY }}" value="{{ $scope['key'] }}" data-part="form-key" />
        @endif
    @endif
    @if ($spoof)
        @method($spoof)
    @endif
    @if ($summary)
        <section x-data="ispaFormSummary" class="mb-6 w-full rounded-lg bg-danger-soft p-4 text-sm text-danger-ink inset-ring inset-ring-danger/30" aria-labelledby="{{ $summaryId }}" data-part="summary">
            <h2 id="{{ $summaryId }}" tabindex="-1" class="text-sm font-semibold outline-offset-4" data-part="summary-title">{{ __('ispa-element::element.form.error_summary') }}</h2>
            <ul class="mt-2 list-disc space-y-1 ps-5">
                @foreach ($summary as $row)
                    <li><a href="#{{ $row['key'] }}" class="font-medium underline underline-offset-2" data-field="{{ $row['key'] }}" data-part="summary-link">{{ $row['label'] }}</a>: {{ $row['message'] }}</li>
                @endforeach
            </ul>
        </section>
    @endif
    {{-- `display: contents` keeps the layout; a disabled fieldset disables every native control inside. --}}
    <fieldset class="contents" @disabled($disabled)>{!! $body !!}</fieldset>
</form>
