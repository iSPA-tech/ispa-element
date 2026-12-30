{{-- Email and password, posted once. The server answers a wrong pair with one message on `email` (Laravel's `auth.failed`). --}}
@props(['action'])
<div {{ $attributes->class('mx-auto w-full max-w-sm') }}>
    <h1 class="mb-4 text-xl font-semibold">Sign in</h1>
    {{-- A second submit is stopped; `pageshow` frees the button when the browser brings the page back with Back. --}}
    <x-ispa::form
        :action="$action"
        method="post"
        layout="vertical"
        x-data="{ busy: false }"
        x-on:submit="busy ? $event.preventDefault() : (busy = true)"
        x-on:pageshow.window="busy = false"
    >
        <x-ispa::form-item name="email" label="Email" required>
            <x-ispa::input name="email" type="email" autocomplete="username" required />
        </x-ispa::form-item>
        <x-ispa::form-item name="password" label="Password" required>
            <x-ispa::input name="password" type="password" autocomplete="current-password" required />
        </x-ispa::form-item>
        <x-ispa::form-item name="remember">
            <x-ispa::checkbox name="remember">Keep me signed in</x-ispa::checkbox>
        </x-ispa::form-item>
        <x-ispa::button native-type="submit" variant="primary" block x-bind:aria-busy="busy">Sign in</x-ispa::button>
    </x-ispa::form>
</div>
