{{--
  What it does: Chooses files with a button or a drop zone, sends them to a server with progress, and lists them with their state.
  How to use it: props name, fileList, action, data, headers, withCredentials, csrf, accept, multiple, maxCount, listType, showUploadList, disabled, dragger; slots default (a button, or the content of the drop zone).
  Without JavaScript this is a native `<input type="file">`: it posts the files under `name` (`name[]` with `multiple`) in a
  normal multipart form, so the surrounding `<x-ispa::form>` needs `enctype="multipart/form-data"`. The default slot (the
  button or the drop zone) waits `hidden` until Alpine (`ispaUpload`) hides the input and takes over.
  With Alpine and `action`: each chosen file goes up at once (core `sendFile`, one multipart request per file, the file under
  the `name` field plus `data`, with `headers`, the CSRF token of `<meta name="csrf-token">` as `X-CSRF-TOKEN` unless the
  `csrf` prop gives one or `headers` has one, and `with-credentials`). The list shows each file with a progressbar, the
  reason when it fails and a remove button; the live region announces start, 25% steps and done, a failure goes to the alert
  region. The native input stops posting its (emptied) files and the answers of the server post instead as hidden
  `name[]` inputs: the first of `path`, `url` or `id` in the JSON answer (or in its `data`). Without `action` the files stay in the input
  and post with the form; the list shows them and removes one by rebuilding the input's files.
  A form that is sent while a file still goes up is refused with the reason under the list, and without a list with a button that cancels the upload; a file whose upload failed stays listed and is not posted.
  A dropped file joins the files of the input (one at a time without `multiple`); a file that `accept` or `maxCount` leaves out is not posted.
  `disabled` also comes from the form around it.
  `fileList` is a list of files that exist already: ['name' => ..., 'url' => ..., 'value' => what posts (default url, else name), 'status' => done|error, 'message' => the reason of an error].
  `old('name')` (a list of what was posted) refills the same way, one done file for each value.
  `class`, `style`, `x-*`, `@*` and ordinary attributes go to the root; `aria-label`, `aria-labelledby`, `aria-describedby` name the input (and the drop zone).
  Footprint: fluid, the drop zone is 100% wide with 24px of padding.
  Vue twin: i-upload (and the a-upload-dragger as `dragger`). Not supported from Blade: `beforeUpload` (a function cannot
  cross), `data` as a function, `fileList` as a two-way binding (Alpine dispatches `change` with `{ file, fileList }`, `remove`, and `reject` with `{ files }` for what `accept` turned away, on the root).
--}}
@aware(['disabled' => false])
@props([
    'name' => 'file',
    'fileList' => null,
    'action' => '',
    'data' => null,
    'headers' => null,
    'withCredentials' => false,
    'csrf' => null,
    'accept' => '',
    'multiple' => false,
    'maxCount' => null,
    'listType' => 'text',
    'showUploadList' => true,
    'disabled' => false,
    'dragger' => false,
])
@php
    use IspaTech\Element\Blade\Support;

    $on = fn ($flag) => ! in_array($flag, [false, null, 'false', 0, '0'], true);
    $disabled = $on($disabled);
    $dragger = $on($dragger);
    $showList = $on($showUploadList);
    $max = is_numeric($maxCount) ? (int) $maxCount : null;
    $several = $on($multiple) || ($max !== null && $max > 1);
    $base = preg_replace('/\[\]$/', '', (string) ($name === '' ? 'file' : $name));
    $inputName = $several ? $base.'[]' : $base;
    $postName = $base.'[]';
    $listType = $listType === 'picture' ? 'picture' : 'text';
    $uploadId = Support::id('upload');

    // The files that exist already: old input (what the answers of the server became on the last post), else the `fileList` prop.
    $field = Support::field($base);
    $old = $field['value'];
    $files = [];
    if (is_array($old) && $old !== []) {
        foreach (array_values($old) as $item) {
            if (is_string($item) && $item !== '') {
                $files[] = ['name' => basename($item), 'url' => null, 'value' => $item, 'status' => 'done', 'message' => null];
            }
        }
    } else {
        foreach (is_iterable($fileList) ? $fileList : [] as $item) {
            $status = in_array(data_get($item, 'status'), ['uploading', 'error'], true) ? data_get($item, 'status') : 'done';
            $url = data_get($item, 'url');
            $href = Support::safeHref($url);
            $files[] = [
                'name' => (string) data_get($item, 'name', ''),
                'url' => $href,
                'value' => $status === 'done' ? (string) (data_get($item, 'value') ?? $url ?? data_get($item, 'name', '')) : null,
                'status' => $status === 'uploading' ? 'done' : $status,
                'message' => data_get($item, 'message') !== null ? (string) data_get($item, 'message') : null,
            ];
        }
    }
    $label = $attributes->get('aria-label') ?? ($attributes->has('aria-labelledby') ? null : __('ispa-element::element.upload.files'));
    $aria = $attributes->only('aria-labelledby')->merge(['aria-describedby' => collect([$attributes->get('aria-describedby'), $field['describedby']])->filter()->implode(' ') ?: null]);
    $hasSlot = trim((string) $slot) !== '';
    $removeLabel = fn (string $fileName) => __('ispa-element::element.upload.remove', ['name' => $fileName]);

    $config = json_encode([
        'action' => (string) $action,
        'name' => $base,
        'data' => (object) (is_array($data) ? $data : []),
        'headers' => (object) (is_array($headers) ? $headers : []),
        'withCredentials' => $on($withCredentials),
        'csrf' => is_string($csrf) && $csrf !== '' && $csrf !== 'true' ? $csrf : null,
        'accept' => (string) $accept,
        'multiple' => $several,
        'maxCount' => $max,
        'listType' => $listType,
        'showUploadList' => $showList,
        'disabled' => $disabled,
        'dragger' => $dragger,
        'files' => array_map(fn ($file) => ['name' => $file['name'], 'url' => $file['url'], 'value' => $file['value'], 'status' => $file['status'], 'message' => $file['message']], $files),
    ]);
    $check = '<svg class="size-4 shrink-0 text-success" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-part="check"><path d="M4 10.5l4 4 8-9" /></svg>';
    $closeIcon = '<svg class="size-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="'.Support::CLOSE_ICON.'" /></svg>';
    $fileIcon = '<svg class="size-5" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M5 2.5h6.5L15 6v11.5H5z M11.5 2.5V6H15" /></svg>';
    $rowClass = 'flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-surface-hover';
    $removeClass = 'flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-faint outline-0 hover:text-ink-muted focus-visible:outline-2 focus-visible:outline-focus';
@endphp
<div {{ $attributes->filter(fn ($v, $k) => ! in_array($k, ['aria-label', 'aria-labelledby', 'aria-describedby'], true))->class(['i-upload'])->merge(['x-data' => "ispaUpload({$config})"]) }} data-list-type="{{ $listType }}">
    {{-- The way in without JavaScript; Alpine hides it when a button or a drop zone takes over. --}}
    <input
        type="file"
        name="{{ $inputName }}"
        class="block w-full text-sm text-ink file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-primary-soft file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-primary-ink disabled:cursor-not-allowed disabled:opacity-60"
        @if ($label !== null) aria-label="{{ $label }}" @endif
        {{ $aria }}
        @if ($accept !== '') accept="{{ $accept }}" @endif
        @if ($several) multiple @endif
        @disabled($disabled)
        data-part="input"
    />
    @if ($hasSlot)
        @if ($dragger)
            <div
                role="button"
                class="flex w-full cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-border-strong bg-surface-sunken px-6 py-8 text-center text-sm text-ink outline-0 transition-colors duration-fast hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none data-[dragging=true]:border-primary data-[dragging=true]:bg-primary-soft {{ $disabled ? 'cursor-not-allowed opacity-60 hover:border-border-strong' : '' }}"
                @if (! $disabled) tabindex="0" @endif
                @if ($disabled) aria-disabled="true" @endif
                @if ($attributes->has('aria-label')) aria-label="{{ $attributes->get('aria-label') }}" @endif
                {{ $aria }}
                data-part="zone"
                hidden
            >{{ $slot }}</div>
        @else
            <span class="inline-block" data-part="trigger" hidden>{{ $slot }}</span>
        @endif
    @endif

    @if ($showList)
        <ul class="m-0 mt-2 list-none space-y-1 p-0" aria-label="{{ __('ispa-element::element.upload.files') }}" data-part="list" @if ($files === []) hidden @endif>
            @foreach ($files as $file)
                <li class="{{ $rowClass }}" data-part="file" data-status="{{ $file['status'] }}">
                    @if ($listType === 'picture')
                        <span class="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-surface-sunken text-ink-faint inset-ring inset-ring-border" data-part="thumbnail">{!! $fileIcon !!}</span>
                    @endif
                    <div class="min-w-0 flex-1">
                        @if ($file['url'] !== null)
                            <a class="block truncate text-primary-ink hover:underline" href="{{ $file['url'] }}" target="_blank" rel="noopener" data-part="name">{{ $file['name'] }}</a>
                        @else
                            <span class="block truncate {{ $file['status'] === 'error' ? 'text-danger-ink' : 'text-ink' }}" data-part="name">{{ $file['name'] }}</span>
                        @endif
                        @if ($file['status'] === 'error')
                            <div class="text-xs text-danger-ink" data-part="status">{{ $file['message'] ?? __('ispa-element::element.upload.failed') }}</div>
                        @endif
                    </div>
                    @if ($file['status'] === 'done') {!! $check !!} @endif
                    <button type="button" class="{{ $removeClass }}" aria-label="{{ $removeLabel($file['name']) }}" data-part="remove" hidden>{!! $closeIcon !!}</button>
                </li>
            @endforeach
        </ul>
    @endif

    {{-- What the files posted, one hidden input for each finished file; Alpine keeps them in step with the list. --}}
    <span class="contents" data-part="inputs">
        @unless ($disabled)
            @foreach ($files as $file)
                @if ($file['status'] === 'done' && $file['value'] !== null)
                    <input type="hidden" name="{{ $postName }}" value="{{ $file['value'] }}" />
                @endif
            @endforeach
        @endunless
    </span>

    {{-- What happens to the files is told here, whether the list is shown or not. --}}
    <div id="{{ $uploadId }}-live" class="sr-only" role="status" aria-live="polite" data-part="live"></div>
    <div id="{{ $uploadId }}-alert" class="sr-only" role="alert" data-part="alert"></div>
    {{-- Why the form was not sent: a file still goes up. --}}
    <p class="m-0 mt-1 text-xs text-danger-ink empty:hidden" role="alert" data-part="error"></p>
    @unless ($showList)
        {{-- No row has a remove button here. --}}
        <button type="button" class="min-h-6 cursor-pointer rounded-sm text-xs font-medium text-primary-ink outline-0 hover:underline focus-visible:outline-2 focus-visible:outline-focus" data-part="cancel" hidden>{{ __('ispa-element::element.upload.cancel') }}</button>
    @endunless

    <template data-part="file-template">
        <li class="{{ $rowClass }}" data-part="file">
            <span class="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-surface-sunken text-ink-faint inset-ring inset-ring-border" data-class-image="size-full object-cover" data-part="thumbnail" hidden>{!! $fileIcon !!}</span>
            <div class="min-w-0 flex-1">
                <span class="block truncate text-ink" data-class-link="text-primary-ink hover:underline" data-class-error="text-danger-ink" data-part="name"></span>
                <div class="mt-1 h-1 overflow-hidden rounded-full bg-border" role="progressbar" aria-valuemin="0" aria-valuemax="100" data-part="progress" hidden>
                    <div class="h-full w-full -translate-x-(--upload-gap) rtl:translate-x-(--upload-gap) rounded-full bg-primary transition-[translate] duration-base motion-reduce:transition-none"></div>
                </div>
                <div class="text-xs text-danger-ink" data-part="status" hidden></div>
            </div>
            {!! str_replace('class="size-4 ', 'hidden class="size-4 ', $check) !!}
            <button type="button" class="{{ $removeClass }}" data-part="remove">{!! $closeIcon !!}</button>
        </li>
    </template>
</div>
