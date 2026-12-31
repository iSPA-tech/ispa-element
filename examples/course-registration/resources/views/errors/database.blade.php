{{-- The database did not answer (bootstrap/app.php). --}}
<x-layout :title="$saving ? 'Not saved' : 'The page did not load'">
    <x-ispa::alert variant="danger" class="mt-4" :message="$saving ? 'The database did not answer, and nothing was changed. Go back and try again.' : 'The database did not answer. Try again in a moment.'">
        <x-slot:action><x-ispa::button :href="$retry">{{ $saving ? 'Back' : 'Try again' }}</x-ispa::button></x-slot:action>
    </x-ispa::alert>
    {{-- Filled only with APP_DEBUG=true. --}}
    <p class="mt-4 text-sm text-ink-muted wrap-anywhere">{{ $reason }}</p>
</x-layout>
