{{--
  What it does: A button that opens the share sheet of the device, or a small menu of share links and a copy-link item when the device has none.
  How to use it: props url, title, targets, native, copy, label; slots none; events none. `url` empty is the current page without its query (`url()->current()`); `targets` are `facebook`, `x`, `linkedin`, `email`. The menu is a `<details>` in the server HTML, so the links work without JavaScript.
  Footprint: fluid, height one button row; the menu floats below it and adds nothing to the page height.
  Vue twin: i-share-button.
--}}
@props([
    'url' => '',
    'title' => '',
    'targets' => ['facebook', 'x', 'linkedin', 'email'],
    'native' => true,
    'copy' => true,
    'label' => '',
])
@php
    $page = $url !== '' ? (string) $url : url()->current();
    $text = (string) $title;
    $name = $label !== '' ? $label : __('ispa-element::element.share_button.label');
    $u = rawurlencode($page);
    $t = rawurlencode($text);
    $builders = [
        'facebook' => ['Facebook', "https://www.facebook.com/sharer/sharer.php?u={$u}"],
        'x' => ['X', "https://x.com/intent/post?url={$u}&text={$t}"],
        'linkedin' => ['LinkedIn', "https://www.linkedin.com/sharing/share-offsite/?url={$u}"],
        'email' => [__('ispa-element::element.share_button.email'), "mailto:?subject={$t}&body={$u}"],
    ];
    $links = [];
    foreach ((array) $targets as $id) {
        if (is_string($id) && isset($builders[$id]) && ! isset($links[$id])) {
            $links[$id] = $builders[$id];
        }
    }
    $config = \IspaTech\Element\Blade\Js::from(['url' => $page, 'title' => $text, 'native' => filter_var($native, FILTER_VALIDATE_BOOLEAN)]);
@endphp
<details {{ $attributes->class('i-share-button relative inline-block') }} x-data="ispaShareButton({{ $config }})" {{ \IspaTech\Element\Blade\Support::beside($attributes, ['x-on:keydown' => 'onKeydown($event)', 'x-on:focusout' => 'onFocusout($event)']) }}>
    <summary class="inline-flex min-h-9 cursor-pointer list-none items-center gap-2 rounded-md bg-surface px-3 text-sm font-medium text-ink inset-ring inset-ring-border-strong hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus [&::-webkit-details-marker]:hidden" data-part="trigger" x-on:click="onTrigger($event)">
        <svg class="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M13 4.5a2.5 2.5 0 11.702 1.737L6.97 9.604a2.518 2.518 0 010 .792l6.733 3.367a2.5 2.5 0 11-.671 1.341l-6.733-3.367a2.5 2.5 0 110-3.475l6.733-3.366A2.52 2.52 0 0113 4.5z" /></svg>
        {{ $name }}
    </summary>
    <div class="absolute start-0 [[data-side=end]>&]:start-auto [[data-side=end]>&]:end-0 top-full z-20 mt-1 w-max min-w-48 max-w-[calc(100vw-2rem)] animate-fade-in rounded-lg bg-surface p-1 text-sm text-ink shadow-lg inset-ring inset-ring-border" data-part="menu">
        <ul class="grid">
@foreach ($links as $id => [$caption, $href])
            <li><a class="flex min-h-9 items-center rounded-md px-3 hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-focus" href="{{ $href }}" @if ($id !== 'email') target="_blank" rel="noopener noreferrer" @endif data-target="{{ $id }}" x-on:click="afterLink()">{{ $caption }}</a></li>
@endforeach
@if (filter_var($copy, FILTER_VALIDATE_BOOLEAN))
            <li class="flex"><x-ispa::copy-button :value="$page" variant="text" size="md" :label="__('ispa-element::element.share_button.copy')" :copied-label="__('ispa-element::element.share_button.copied')" /></li>
@endif
        </ul>
    </div>
</details>
