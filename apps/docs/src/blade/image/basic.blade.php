@php
    // Inline SVG pictures keep the example offline and deterministic.
    $svg = fn (string $from, string $to, int $w, int $h) => 'data:image/svg+xml,'.rawurlencode('<svg xmlns="http://www.w3.org/2000/svg" width="'.$w.'" height="'.$h.'" viewBox="0 0 '.$w.' '.$h.'"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="'.$from.'"/><stop offset="1" stop-color="'.$to.'"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>');
    $hero = $svg('#0e7490', '#1e293b', 1280, 720);
    $lake = $svg('#2563eb', '#a5f3fc', 640, 360);
@endphp
<div class="grid max-w-3xl gap-6 p-6">
    <x-ispa::image :src="$hero" alt="A hero picture" :width="1280" :height="720" priority />
    <div class="grid gap-6 sm:grid-cols-2">
        <x-ispa::image :src="$lake" alt="A lake at noon" :width="640" :height="360" />
        <x-ispa::image :src="$lake" alt="A square crop of the lake" ratio="1/1" />
        <x-ispa::image :src="$lake" alt="" ratio="4/3" fit="contain" placeholder="none" />
        <x-ispa::image src="data:image/png;base64,AAAA" alt="A picture that failed" ratio="4/3" />
    </div>
</div>
