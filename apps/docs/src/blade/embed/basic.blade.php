@php
    // Inline pictures, so the example reaches no other host: a facade loads nothing until it is pressed.
    $svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 360'><rect width='640' height='360' fill='#334155'/><circle cx='480' cy='110' r='60' fill='#f59e0b'/><path d='M0 360 L180 170 L320 300 L430 220 L640 360Z' fill='#1e293b'/></svg>";
    $poster = 'data:image/svg+xml;base64,'.base64_encode($svg);
@endphp
<div class="grid max-w-2xl grid-cols-[minmax(0,1fr)] gap-8 p-6">
    <section>
        <h2 class="mb-2 text-sm font-medium text-ink-muted">Video</h2>
        <x-ispa::embed src="https://youtu.be/dQw4w9WgXcQ?si=abc" title="Welcome film" :poster="$poster" />
    </section>
    <section>
        <h2 class="mb-2 text-sm font-medium text-ink-muted">Map</h2>
        <x-ispa::embed src="https://www.google.com/maps/embed/v1/place?key=demo&q=Hue+Citadel" title="Our campus" ratio="auto" :height="260" />
    </section>
    <section>
        <h2 class="mb-2 text-sm font-medium text-ink-muted">Another page</h2>
        <x-ispa::embed src="https://embed.example.test/calendar" title="Course calendar" ratio="4/3" :facade="true" />
    </section>
</div>
