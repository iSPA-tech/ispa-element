@php
    // Inline SVG pictures keep the example offline and deterministic: the same scene, dull and then bright.
    $scene = fn (string $sky, string $sun, string $hill) => 'data:image/svg+xml,'.rawurlencode('<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720"><rect width="1280" height="720" fill="'.$sky.'"/><circle cx="900" cy="200" r="90" fill="'.$sun.'"/><path d="M0 720V470C260 380 480 520 720 440s360-80 560-10v290z" fill="'.$hill.'"/></svg>');
    $before = ['src' => $scene('#9ca3af', '#d1d5db', '#6b7280'), 'alt' => 'The valley on a grey day'];
    $after = ['src' => $scene('#38bdf8', '#fde047', '#16a34a'), 'alt' => 'The same valley in the sun'];
@endphp
<div class="grid max-w-2xl gap-3 p-6" x-data="{ position: 50 }" x-on:input="position = $event.target.value">
    <x-ispa::compare-slider :before="$before" :after="$after" ratio="16/9" />
    <p class="m-0 text-sm text-ink-muted" data-testid="position" x-text="'Divider at ' + position + '%'">Divider at 50%</p>
</div>
