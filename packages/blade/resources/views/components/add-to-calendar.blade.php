{{--
  What it does: A button that opens a small menu of links to add one event to Google Calendar, Outlook.com or any calendar app through an .ics file, with no request to a third party until the visitor chooses.
  How to use it: props title, start, end, location, description, url, repeat, until, label, filename, variant, size; slots none; events none.
  `start` is an ISO string: with an offset or `Z` a fixed moment, with no offset floating local time, a date alone all-day. The links and the file are
  built on the server (`IspaTech\Element\Blade\Calendar`, the same reading as the core module), so every `href` works with no script (with scripts off the same links show in a plain list, because the menu panel needs Alpine
  to open; `ispaDropdown` and `ispaMenu`). Nothing is rendered without a title or with a start that is not a date.
  Deviation from the Vue twin: the root is the dropdown element (attributes land on it), and the menu closes through the dropdown's own click handler.
  Footprint: fluid, height the height of the chosen button size; the menu floats below it and adds nothing to the page height.
  Needs: button, dropdown.
  Vue twin: i-add-to-calendar.
--}}
@props([
    'title' => '',
    'start' => '',
    'end' => '',
    'location' => '',
    'description' => '',
    'url' => '',
    'repeat' => 'none',
    'until' => '',
    'label' => '',
    'filename' => 'event.ics',
    'variant' => 'default',
    'size' => 'sm',
])
@php
    $event = \IspaTech\Element\Blade\Calendar::event(compact('title', 'start', 'end', 'location', 'description', 'url', 'repeat', 'until'));
    $name = $label !== '' ? $label : __('ispa-element::element.add_to_calendar.label');
    $outlook = $event ? \IspaTech\Element\Blade\Calendar::outlookUrl($event) : null;
    $item = 'flex min-h-11 items-center rounded px-3 hover:bg-surface-hover focus:bg-surface-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus';
@endphp
@if ($event)
<x-ispa::dropdown :attributes="$attributes->class('i-add-to-calendar')" :trigger="['click']">
    <x-ispa::button :variant="$variant" :size="$size">
        <x-slot:icon><svg class="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M5.75 2a.75.75 0 01.75.75V4h7V2.75a.75.75 0 011.5 0V4h.25A2.75 2.75 0 0118 6.75v8.5A2.75 2.75 0 0115.25 18H4.75A2.75 2.75 0 012 15.25v-8.5A2.75 2.75 0 014.75 4H5V2.75A.75.75 0 015.75 2zm-1 5.5c-.69 0-1.25.56-1.25 1.25v6.5c0 .69.56 1.25 1.25 1.25h10.5c.69 0 1.25-.56 1.25-1.25v-6.5c0-.69-.56-1.25-1.25-1.25H4.75z" /></svg></x-slot:icon>
        {{ $name }}
    </x-ispa::button>
    <noscript>
        <ul class="m-0 ms-2 inline-flex list-none flex-wrap gap-x-3 p-0 text-sm">
            <li><a class="text-primary-ink underline" href="{{ \IspaTech\Element\Blade\Calendar::googleUrl($event) }}" target="_blank" rel="noopener">{{ __('ispa-element::element.add_to_calendar.google') }}</a></li>
@if ($outlook !== null)
            <li><a class="text-primary-ink underline" href="{{ $outlook }}" target="_blank" rel="noopener">{{ __('ispa-element::element.add_to_calendar.outlook') }}</a></li>
@endif
            <li><a class="text-primary-ink underline" href="{{ \IspaTech\Element\Blade\Calendar::dataUrl($event) }}" download="{{ $filename }}">{{ __('ispa-element::element.add_to_calendar.ics') }}</a></li>
        </ul>
    </noscript>
    <x-slot:overlay>
        <ul role="menu" aria-orientation="vertical" aria-label="{{ $name }}" tabindex="0" class="m-0 grid w-max min-w-48 max-w-[calc(100vw-2rem)] list-none p-0 text-sm text-ink outline-none" x-data="ispaMenu({ selectable: false })">
            <li role="none"><a role="menuitem" tabindex="-1" class="{{ $item }}" href="{{ \IspaTech\Element\Blade\Calendar::googleUrl($event) }}" target="_blank" rel="noopener" data-key="google" data-target="google">{{ __('ispa-element::element.add_to_calendar.google') }}</a></li>
@if ($outlook !== null)
            <li role="none"><a role="menuitem" tabindex="-1" class="{{ $item }}" href="{{ $outlook }}" target="_blank" rel="noopener" data-key="outlook" data-target="outlook">{{ __('ispa-element::element.add_to_calendar.outlook') }}</a></li>
@endif
            <li role="none"><a role="menuitem" tabindex="-1" class="{{ $item }}" href="{{ \IspaTech\Element\Blade\Calendar::dataUrl($event) }}" download="{{ $filename }}" data-key="ics" data-target="ics">{{ __('ispa-element::element.add_to_calendar.ics') }}</a></li>
        </ul>
    </x-slot:overlay>
</x-ispa::dropdown>
@endif
