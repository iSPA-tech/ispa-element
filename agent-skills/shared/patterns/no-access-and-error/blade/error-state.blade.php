{{--
    The page for "not allowed", "not there" and "the server failed". Laravel shows resources/views/errors/403.blade.php,
    404.blade.php and 500.blade.php by itself; each of them is your layout with <x-error-state status="403" /> in it.
    It reads no session and no database, so that it still draws when those fail.
--}}
@props(['status', 'home' => '/', 'reference' => null])
@php
    [$title, $text] = [
        '403' => ['You do not have access', 'Your account may not open this page. Ask an administrator if you need it.'],
        '404' => ['Page not found', 'The address may be wrong, or the page was removed.'],
        '500' => ['Something went wrong', 'The server failed. Your last change may not be saved.'],
    ][(string) $status];
@endphp
<section {{ $attributes->class('mx-auto flex max-w-md flex-col items-start gap-3 py-10') }}>
    <p class="text-sm font-semibold text-ink-muted">Error {{ $status }}</p>
    <h1 class="text-xl font-semibold">{{ $title }}</h1>
    <p class="text-sm text-ink-muted">{{ $text }}</p>
    @if ($reference)
        <p class="text-sm text-ink-muted">Reference: <code class="break-all">{{ $reference }}</code></p>
    @endif
    <x-ispa::button :href="$home" variant="primary">Back to home</x-ispa::button>
</section>
