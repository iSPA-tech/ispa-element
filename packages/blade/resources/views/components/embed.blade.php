{{--
  What it does: A video, a map or any page in a frame that keeps its box, with a poster and one button first for a video or a map, so nothing of a third party loads before the visitor asks.
  How to use it: props src, title, ratio, height, facade, poster, youtubePoster; slots none; events none. Without a `poster` the picture of a YouTube video is loaded from i.ytimg.com with the page; `:youtube-poster="false"` leaves it out, and then nothing is asked of Google before the click; the setting `ispa-element.embed.youtube_poster` = false does the same for every embed of the site, and the attribute on a tag wins over it. `src` takes a YouTube address of any form, a Vimeo page address, a Google Maps embed address or any `https:` page; anything else renders nothing. The script `ispaEmbed` swaps the facade for the frame; without it the facade is a link to the original address.
  Footprint: fluid, height set by ratio, or by height with ratio auto; the frame replaces the facade in the same box, so nothing shifts.
  Vue twin: i-embed.
--}}
@props([
    'src' => '',
    'title' => '',
    'ratio' => '16/9',
    'height' => 360,
    'facade' => null,
    'poster' => '',
    'youtubePoster' => null,
])
@php
    // The tag wins; without it the site setting decides, which keeps the released picture unless a site changes it.
    $youtubePoster ??= config('ispa-element.embed.youtube_poster', true);
    $embed = \IspaTech\Element\Blade\Embed::parse((string) $src);
    $kind = $embed['provider'];
    // Vimeo is a video too: the parser gives it an id.
    $video = $kind === 'youtube' || isset($embed['id']);
    $facadeOn = $facade === null ? ($kind === 'map' || $video) : filter_var($facade, FILTER_VALIDATE_BOOLEAN);
    $name = $title !== '' ? (string) $title : ($video ? __('ispa-element::element.embed.video') : ($kind === 'map' ? __('ispa-element::element.embed.map') : __('ispa-element::element.embed.content')));
    $label = str_replace('{title}', $name, $kind === 'map' ? __('ispa-element::element.embed.show_map') : ($video ? __('ispa-element::element.embed.play') : __('ispa-element::element.embed.show')));
    $posterSrc = $poster !== '' ? (string) $poster : ($kind === 'youtube' && isset($embed['id']) && filter_var($youtubePoster, FILTER_VALIDATE_BOOLEAN) ? \IspaTech\Element\Blade\Embed::poster($embed['id']) : '');
    $mapLink = $kind === 'map' ? \IspaTech\Element\Blade\Embed::mapLink($embed['src']) : '';
    $original = $kind === 'map' ? ($mapLink !== '' ? $mapLink : (string) $embed['src']) : trim((string) $src);
    $boxes = ['16/9' => 'aspect-video', '4/3' => 'aspect-4/3', '1/1' => 'aspect-square'];
    $auto = $ratio === 'auto';
    $boxClass = $auto ? 'h-(--embed-height)' : ($boxes[$ratio] ?? 'aspect-video');
    $pixels = is_numeric($height) && (int) $height > 0 ? (int) $height : 360;
    $allow = $video ? 'autoplay; encrypted-media; picture-in-picture; fullscreen' : '';
    $frameClass = 'absolute inset-0 size-full border-0';
@endphp
@if ($embed['src'] !== '')
<div {{ $attributes->class('i-embed') }} @if ($facadeOn) x-data="ispaEmbed()" data-frame-src="{{ \IspaTech\Element\Blade\Embed::frameSrc($embed, true) }}" data-title="{{ $name }}" data-allow="{{ $allow }}" data-frame-class="{{ $frameClass }}" @endif>
    <div class="relative w-full overflow-hidden rounded-lg bg-surface-sunken {{ $boxClass }}" @if ($auto) style="--embed-height: {{ $pixels }}px" @endif data-part="box" data-state="{{ $facadeOn ? 'facade' : 'loaded' }}">
@if (! $facadeOn)
        <iframe class="{{ $frameClass }}" src="{{ \IspaTech\Element\Blade\Embed::frameSrc($embed, false) }}" title="{{ $name }}" @if ($allow !== '') allow="{{ $allow }}" @endif loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen data-part="frame"></iframe>
@else
        <a href="{{ $original }}" class="group absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus" data-part="facade" x-on:click="play($event)">
@if ($posterSrc !== '')
            <img class="absolute inset-0 size-full object-cover" src="{{ $posterSrc }}" alt="" loading="lazy" data-part="poster" />
@endif
            <span class="relative flex size-14 items-center justify-center rounded-full bg-ink/70 text-surface transition-transform duration-fast ease-standard motion-reduce:transition-none expressive:group-hover:scale-110" data-part="play-icon" aria-hidden="true">
@if ($kind === 'map')
                <svg class="size-7" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M9.69 18.933l.003.001C9.89 19.02 10 19 10 19s.11.02.308-.066l.002-.001.006-.003.018-.008a5.741 5.741 0 00.281-.14c.186-.096.446-.24.757-.433.62-.384 1.445-.966 2.274-1.765C15.302 14.988 17 12.493 17 9A7 7 0 103 9c0 3.492 1.698 5.988 3.355 7.584a13.731 13.731 0 002.273 1.765 11.842 11.842 0 00.976.544l.062.029.018.008.006.003zM10 11.25a2.25 2.25 0 100-4.5 2.25 2.25 0 000 4.5z" clip-rule="evenodd" /></svg>
@else
                <svg class="size-7" viewBox="0 0 20 20" fill="currentColor"><path d="M6.3 2.84A1.5 1.5 0 004 4.11v11.78a1.5 1.5 0 002.3 1.27l9.34-5.89a1.5 1.5 0 000-2.54L6.3 2.84z" /></svg>
@endif
            </span>
            <span class="relative max-w-full rounded-md bg-surface/90 px-2.5 py-1 text-center text-sm font-medium text-ink" data-part="label">{{ $label }}</span>
        </a>
@endif
    </div>
@if ($mapLink !== '')
    <a href="{{ $mapLink }}" class="mt-2 inline-block rounded-sm text-sm text-primary-ink underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus" target="_blank" rel="noopener noreferrer" data-part="map-link">{{ __('ispa-element::element.embed.open_map') }}</a>
@endif
</div>
@endif
