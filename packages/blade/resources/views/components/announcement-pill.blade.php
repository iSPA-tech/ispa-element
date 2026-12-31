{{--
  What it does: A small rounded link with a short "New" chip and one line of text, for a release note or an announcement above a page headline.
  How to use it: props href, badge, tone; slots default; events none. `href` is required. Alpine puts the full text in `title` only while the text is cut.
  Footprint: fluid, height 32px, one line; as wide as its content and never wider than the container.
  Vue twin: i-announcement-pill.
--}}
@props([
    'href' => '',
    'badge' => '',
    'tone' => 'primary',
])
@php
    if ($href === '') {
        throw new \InvalidArgumentException('announcement-pill needs href');
    }
    $tones = [
        'primary' => ['link' => 'border-primary/30 bg-primary-soft text-primary-ink', 'chip' => 'bg-primary text-on-primary'],
        'neutral' => ['link' => 'border-border bg-surface text-ink', 'chip' => 'bg-primary-soft text-primary-ink'],
    ];
    $look = $tones[$tone] ?? $tones['primary'];
@endphp
<a {{ $attributes->class(['i-announcement-pill group relative inline-flex h-8 max-w-full items-center gap-2 overflow-hidden rounded-full border px-3 text-sm font-medium no-underline transition-colors duration-fast ease-standard focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none', $look['link']])->merge(['href' => $href, 'x-data' => '{ full: \'\' }', ...\IspaTech\Element\Blade\Support::beside($attributes, ['x-init' => "const el = \$refs.text; const measure = () => { full = el.scrollWidth > el.clientWidth ? el.textContent.trim() : '' }; measure(); if (typeof ResizeObserver === 'function') new ResizeObserver(measure).observe(el)"])->getAttributes(), 'x-bind:title' => 'full || null']) }}>
    @if ($badge !== '')<span class="shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold {{ $look['chip'] }}" data-part="badge">{{ $badge }}</span>@endif
    <span class="min-w-0 truncate" data-part="text" x-ref="text">{{ $slot }}</span>
    <svg class="size-4 shrink-0 transition-transform duration-fast ease-standard group-hover:translate-x-0.5 group-focus-visible:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5 rtl:group-focus-visible:-translate-x-0.5 motion-reduce:transition-none" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" data-part="arrow"><path fill-rule="evenodd" clip-rule="evenodd" d="M3 10a.75.75 0 01.75-.75h10.638L10.23 5.29a.75.75 0 111.04-1.08l5.5 5.25a.75.75 0 010 1.08l-5.5 5.25a.75.75 0 11-1.04-1.08l4.158-3.96H3.75A.75.75 0 013 10z" /></svg>
    <span class="pointer-events-none absolute inset-y-0 left-0 hidden w-1/3 bg-linear-to-r from-transparent via-white/40 to-transparent expressive:block expressive:animate-pill-sheen dark:via-white/15" aria-hidden="true" data-part="sheen"></span>
</a>
