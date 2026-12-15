{{--
  What it does: A decorative pattern behind a section: a line grid, a dot grid or soft aurora colour, with an optional fade at the edges.
  How to use it: props variant, fade, color; slots none. Put it first inside a `relative isolate` section.
  Footprint: fluid, height fills the positioned parent; adds no height of its own.
  Vue twin: i-backdrop.
--}}
@props([
    'variant' => 'grid',
    'fade' => 'radial',
    'color' => 'neutral',
])
@php
    // Class strings below are the Vue component's, unchanged.
    $fades = [
        'none' => '',
        'bottom' => '[mask-image:linear-gradient(to_bottom,#000_40%,transparent)]',
        'radial' => '[mask-image:radial-gradient(ellipse_at_center,#000_30%,transparent_75%)]',
    ];
    $patterns = [
        'grid' => [
            'neutral' => 'bg-[image:linear-gradient(to_right,var(--color-border)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-border)_1px,transparent_1px)] bg-size-[48px_48px]',
            'primary' => 'bg-[image:linear-gradient(to_right,color-mix(in_oklab,var(--color-primary)_25%,transparent)_1px,transparent_1px),linear-gradient(to_bottom,color-mix(in_oklab,var(--color-primary)_25%,transparent)_1px,transparent_1px)] bg-size-[48px_48px]',
        ],
        'dots' => [
            'neutral' => 'bg-[image:radial-gradient(var(--color-border-strong)_1px,transparent_1px)] bg-size-[20px_20px]',
            'primary' => 'bg-[image:radial-gradient(color-mix(in_oklab,var(--color-primary)_45%,transparent)_1px,transparent_1px)] bg-size-[20px_20px]',
        ],
    ];
    $beamColors = ['neutral' => 'via-ink-faint', 'primary' => 'via-primary'];
    $blobColors = [
        'neutral' => ['bg-ink/10', 'bg-ink-muted/10', 'bg-ink-faint/15'],
        'primary' => ['bg-primary/30', 'bg-info/25', 'bg-primary/20'],
    ];
    // Where each blob sits, how far it drifts, and its own start offset so the three never move together.
    $blobSpots = [
        ['place' => '-top-24 left-[5%] size-72 sm:size-96 [--aurora-x:10%] [--aurora-y:8%]', 'delay' => '0s'],
        ['place' => 'top-1/4 right-[5%] size-64 sm:size-80 [--aurora-x:-12%] [--aurora-y:6%]', 'delay' => '-6s'],
        ['place' => '-bottom-24 left-1/3 size-72 sm:size-96 [--aurora-x:8%] [--aurora-y:-10%]', 'delay' => '-12s'],
    ];
    $kind = in_array($variant, ['dots', 'aurora'], true) ? $variant : 'grid';
    $tone = $color === 'primary' ? 'primary' : 'neutral';
    $layerClass = $fades[$fade] ?? $fades['radial'];
    $beamColor = $beamColors[$tone];
@endphp
<div {{ $attributes->class(['i-backdrop pointer-events-none absolute inset-0 -z-10 overflow-hidden']) }} data-variant="{{ $kind }}" aria-hidden="true">
    <div data-part="layer" class="absolute inset-0 {{ $layerClass }}">
        @if ($kind === 'aurora')
            @foreach ($blobSpots as $i => $spot)
                <div data-part="blob" class="absolute rounded-full blur-3xl expressive:animate-aurora {{ $spot['place'] }} {{ $blobColors[$tone][$i] }}" style="animation-delay: {{ $spot['delay'] }}"></div>
            @endforeach
        @else
            <div data-part="pattern" class="absolute inset-0 {{ $patterns[$kind][$tone] }}"></div>
            @if ($kind === 'grid')
                <div data-part="beam" class="absolute top-[192px] left-0 hidden h-px w-1/5 bg-linear-to-r from-transparent to-transparent expressive:block expressive:animate-beam [--beam-x:1] {{ $beamColor }}"></div>
                <div data-part="beam" class="absolute top-0 left-[240px] hidden h-1/5 w-px bg-linear-to-b from-transparent to-transparent expressive:block expressive:animate-beam [--beam-y:1] {{ $beamColor }}" style="animation-delay: -3s"></div>
            @endif
        @endif
    </div>
</div>
