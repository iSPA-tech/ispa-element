{{--
  What it does: A headline or sentence whose words enter with a mask, a stagger, a sweeping highlight or a rotating keyword, while the full text stays in the page for readers, search engines and visitors without JavaScript.
  How to use it: props text, effect, as, words, autoplay, interval; slots none; events none. Put it inside the heading: <h1><x-ispa::text-effect text="..." /></h1>. The root carries x-ispa-reveal; the effects are expressive: utilities.
  Footprint: fluid, height the height of the text; the effect never changes it.
  Vue twin: i-text-effect.
--}}
@props([
    'text' => '',
    'effect' => 'words',
    'as' => 'span',
    'words' => [],
    'autoplay' => false,
    'interval' => 2400,
])
@php
    $tag = preg_match('/^[a-z][a-z0-9]*$/i', (string) $as) ? strtolower((string) $as) : 'span';
    $text = (string) $text;
    $words = array_values(array_map('strval', (array) $words));
    $rotate = $effect === 'rotate';
    $auto = $rotate && $autoplay && count($words) > 1;

    $inner = '';
    if ($rotate) {
        $at = strpos($text, '{word}');
        [$before, $after] = $at === false ? [$text !== '' ? $text.' ' : '', ''] : [substr($text, 0, $at), substr($text, $at + 6)];
        $inner = e($before)
            .'<span class="relative expressive:inline-block expressive:animate-count" data-part="rotating-word"'.($autoplay ? ' aria-hidden="true"' : '').'>'.e($words[0] ?? '').'</span>'
            .($autoplay ? '<span class="sr-only" data-part="list">'.e(implode(', ', $words)).'</span>' : '')
            .e($after);
    } elseif ($effect === 'mask') {
        foreach (explode("\n", $text) as $line) {
            $inner .= '<span class="block expressive:overflow-hidden" data-part="line"><span class="block expressive:transition-[translate] expressive:duration-slower expressive:ease-smooth expressive:group-data-[reveal=pending]:translate-y-full">'.e($line).'</span></span>';
        }
    } elseif ($effect === 'highlight') {
        $inner = '<mark class="relative isolate bg-transparent text-inherit [box-decoration-break:clone] before:absolute before:inset-0 before:-z-10 before:origin-left before:rounded-sm before:bg-primary-soft expressive:before:transition-[scale] expressive:before:duration-slower expressive:before:ease-smooth expressive:group-data-[reveal=pending]:before:scale-x-0">'.e($text).'</mark>';
    } else {
        foreach (preg_split('/\s+/u', $text, -1, PREG_SPLIT_NO_EMPTY) ?: [] as $i => $word) {
            // Stagger: 60ms a word, capped at the twelfth so a long sentence does not take seconds.
            $inner .= ($i ? ' ' : '').'<span class="expressive:inline-block expressive:transition-[translate,opacity] expressive:duration-slow expressive:ease-smooth expressive:delay-(--d) expressive:group-data-[reveal=pending]:translate-y-2 expressive:group-data-[reveal=pending]:opacity-0" data-part="word" style="--d: '.(min($i, 11) * 60).'ms">'.e($word).'</span>';
        }
    }
@endphp
<{{ $tag }} {{ $attributes->class('i-text-effect group')->merge(['data-effect' => $effect, 'x-ispa-reveal' => '']) }}@if ($auto) x-data="ispaTextEffect({ interval: {{ (int) $interval }} })" @else x-data @endif @if ($auto) data-words="{{ json_encode($words, JSON_UNESCAPED_UNICODE) }}"@endif>{!! $inner !!}@if ($auto)<button type="button" class="ml-2 inline-grid size-6 place-items-center rounded-full align-middle text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:hidden" aria-pressed="false" aria-label="{{ __('ispa-element::element.text_effect.pause') }}" data-part="control" @click="toggle()" hidden><svg class="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path data-icon="play" hidden d="M6.3 2.84A1.5 1.5 0 004 4.11v11.78a1.5 1.5 0 002.3 1.27l9.34-5.89a1.5 1.5 0 000-2.54L6.3 2.84z" /><path data-icon="pause" d="M5.75 3a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75A.75.75 0 007.25 3h-1.5zm7 0a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75a.75.75 0 00-.75-.75h-1.5z" /></svg></button>@endif</{{ $tag }}>
