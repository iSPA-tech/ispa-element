{{--
  What it does: One customer quote with the person who said it, an optional photo and star rating, and optional Review structured data.
  How to use it: props quote, author, role, avatar, rating, jsonLd, itemReviewed (['name' => ..., 'type' => ...]); slot default replaces the quote. Structured data is written only with jsonLd, itemReviewed and a rating above 0.
  Footprint: fluid, the quote plus one line for the person.
  Vue twin: i-testimonial.
--}}
@props([
    'quote' => '',
    'author' => '',
    'role' => '',
    'avatar' => '',
    'rating' => 0,
    'jsonLd' => false,
    'itemReviewed' => null,
])
@php
    $stars = min(5, max(0, (float) $rating));
    $reviewed = is_array($itemReviewed) && ! empty($itemReviewed['name']) ? $itemReviewed : null;
    $data = $jsonLd && $reviewed && $stars > 0 ? [
        '@context' => 'https://schema.org',
        '@type' => 'Review',
        'reviewBody' => (string) $quote,
        'author' => ['@type' => 'Person', 'name' => (string) $author],
        'reviewRating' => ['@type' => 'Rating', 'ratingValue' => $stars == (int) $stars ? (int) $stars : $stars, 'bestRating' => 5],
        'itemReviewed' => ['@type' => (string) ($reviewed['type'] ?? 'Organization') ?: 'Organization', 'name' => (string) $reviewed['name']],
    ] : null;
@endphp
<figure {{ $attributes->class('i-testimonial m-0 flex flex-col gap-4 rounded-xl bg-surface p-6 text-ink inset-ring inset-ring-border') }}>
    @if ($stars > 0)
        <div data-part="rating"><x-ispa::rate :value="$stars" :allow-half="true" :disabled="true" /></div>
    @endif
    <blockquote class="m-0 text-base/7"><p class="m-0">@if ($slot->isNotEmpty()){{ $slot }}@else{{ $quote }}@endif</p></blockquote>
    <figcaption class="mt-auto flex items-center gap-3">
        @if ($avatar !== '')
            <x-ispa::image :src="$avatar" alt="" ratio="1/1" :width="40" :height="40" class="size-10 shrink-0 overflow-hidden rounded-full" />
        @endif
        <div class="min-w-0">
            <div class="truncate text-sm font-semibold" data-part="author">{{ $author }}</div>
            @if ($role !== '')<div class="truncate text-sm text-ink-muted" data-part="role">{{ $role }}</div>@endif
        </div>
    </figcaption>
    @if ($data)
        <script type="application/ld+json">{!! json_encode($data, JSON_HEX_TAG | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) !!}</script>
    @endif
</figure>
