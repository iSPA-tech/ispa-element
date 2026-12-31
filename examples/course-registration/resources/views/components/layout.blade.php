{{--
  The shell of every page: name of the centre, navigation, the person at the desk, theme switch, heading, toasts.
  Slots: `actions` beside the heading, `above` over it (a breadcrumb). `heading-focus="false"` when the page has a better place for
  the focus after a save.
--}}
@props(['title', 'headingFocus' => true])
@php
    // An unknown address never reaches the session, and there is no `$errors` then.
    $refusal = isset($errors) ? $errors->first('enrolment') : null;
@endphp
<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex">
    <title>{{ $title }} - {{ config('app.name') }}</title>
    <link rel="icon" href="data:,">
    {{-- Sets the stored theme before the first paint, so a dark page does not flash white. --}}
    <x-ispa::theme-head />
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="font-sans bg-bg text-ink antialiased print:bg-white print:text-black">
    <a href="#content" class="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2">Skip to content</a>

    <header class="border-b border-border bg-surface print:hidden">
        <div class="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 px-4 lg:px-8">
            <a href="{{ route('today') }}" class="min-w-0 flex-1 py-3 text-sm/tight font-semibold text-balance text-primary-ink md:flex-none md:text-base">{{ config('app.name') }}</a>
            <div class="flex items-center gap-2 md:order-last md:ml-auto">
                {{-- There is no login. The name goes into the history of the enrolments. --}}
                <x-ispa::form method="put" :action="route('desk')" x-data x-on:change="$el.requestSubmit()">
                    <x-ispa::select name="desk" class="w-36" aria-label="At the desk" :model-value="App\Support\Desk::person()" :options="config('centre.desk')" />
                    <noscript><button class="underline">Change</button></noscript>
                </x-ispa::form>
                <x-ispa::theme-switch variant="toggle" class="shrink-0" />
            </div>
            <nav aria-label="Main" class="-mx-1 flex basis-full gap-1 md:basis-auto">
                @foreach (['today' => ['Today', 'today'], 'courses.index' => ['Courses', 'courses.*'], 'students.index' => ['Students', 'students.*']] as $route => [$label, $pattern])
                    <a href="{{ route($route) }}" @if (request()->routeIs($pattern)) aria-current="{{ request()->routeIs($route) ? 'page' : 'true' }}" @endif
                        class="border-b-2 border-transparent px-3 py-3 text-sm text-ink-muted hover:text-ink aria-[current]:border-primary-mark aria-[current]:font-semibold aria-[current]:text-ink">{{ $label }}</a>
                @endforeach
            </nav>
        </div>
    </header>

    <main id="content" tabindex="-1" class="mx-auto max-w-6xl px-4 py-6 outline-none lg:px-8 print:max-w-none print:p-0">
        {{ $above ?? '' }}
        <div class="flex flex-wrap items-center justify-between gap-3">
            {{-- A save loads the page again: the focus then starts here and not at the top of the page. --}}
            <h1 tabindex="-1" class="text-2xl font-semibold text-balance outline-offset-4" @if ($headingFocus && ! $refusal && session('status')) autofocus @endif>{{ $title }}</h1>
            {{ $actions ?? '' }}
        </div>

        @if ($refusal)
            {{-- A button was refused, not a field: somebody else was faster, or the page was old. --}}
            <div tabindex="-1" autofocus class="mt-4 rounded-md outline-offset-2"><x-ispa::alert variant="danger" :message="$refusal" /></div>
        @endif

        {{ $slot }}
    </main>

    {{-- Every search, page and save loads a page: this says so while the next one is on its way. --}}
    <div x-data="{ loading: false }" x-on:beforeunload.window="loading = true" x-on:pageshow.window="loading = false">
        <p role="status" x-cloak x-show="loading" class="fixed inset-x-0 top-0 z-50 bg-primary py-1 text-center text-sm text-on-primary print:hidden">Loading…</p>
    </div>

    <x-ispa::strings />
    <x-ispa::toast />
    @if (session('status'))
        <div x-data x-init="$ispaToast.success(@js(session('status')))"></div>
    @endif
</body>
</html>
