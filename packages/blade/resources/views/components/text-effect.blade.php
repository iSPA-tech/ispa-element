{{--
  What it does: A headline or sentence whose words enter with a mask, a stagger, a sweeping highlight or a rotating keyword, while the full text stays in the page for readers, search engines and visitors without JavaScript.
  How to use it: props text, effect, as, words, autoplay, interval, mark, color, size, speed; slots none; events none. Put it inside the heading: <h1><x-ispa::text-effect text="..." /></h1>. The root carries x-ispa-reveal; the effects are expressive: utilities.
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
    'mark' => 'underline',
    'color' => 'primary',
    'size' => 120,
    'speed' => 'slow',
])
@php
    $tag = in_array(strtolower((string) $as), ['span', 'p', 'div', 'strong', 'em', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'], true) ? strtolower((string) $as) : 'span';
    $text = (string) $text;
    $words = array_values(array_map('strval', (array) $words));
    $rotate = $effect === 'rotate';
    $auto = $rotate && $autoplay && count($words) > 1;

    $inner = '';
    if ($rotate) {
        $at = strpos($text, '{word}');
        [$before, $after] = $at === false ? [$text !== '' ? $text.' ' : '', ''] : [substr($text, 0, $at), substr($text, $at + 6)];
        $inner = e($before)
            .'<span class="relative expressive:inline-block expressive:animate-count" data-part="rotating-word"'.($auto ? ' aria-hidden="true"' : '').'>'.e($words[0] ?? '').'</span>'
            .($auto ? '<span class="sr-only" data-part="list">'.e(implode(', ', $words)).'</span>' : '')
            .e($after);
    } elseif ($effect === 'annotate') {
        $mark = in_array($mark, ['underline', 'circle', 'box', 'highlight'], true) ? $mark : 'underline';
        $color = in_array($color, ['warning', 'danger'], true) ? $color : 'primary';
        $paths = [
            'underline' => 'M2 17 C 20 13, 38 20, 58 16 S 88 18, 98 14',
            'circle' => 'M52 3 C 80 1, 98 7, 96 13 C 94 20, 62 23, 40 22 C 14 21, 2 15, 5 9 C 9 3, 36 2, 68 4',
            'box' => 'M4 5 L96 3 L97 20 L3 21 L5 4',
            'highlight' => 'M0 7 L100 3 L99 20 L1 22 Z',
        ];
        $place = [
            'underline' => 'left-0 top-full -mt-[0.15em] h-[0.5em] w-full',
            'circle' => 'left-[-0.4em] top-[-0.25em] h-[calc(100%+0.5em)] w-[calc(100%+0.8em)]',
            'box' => 'left-[-0.2em] top-[-0.1em] h-[calc(100%+0.2em)] w-[calc(100%+0.4em)]',
            'highlight' => '-z-10 left-0 bottom-0 h-[0.75em] w-full',
        ];
        $ink = ['primary' => 'text-primary', 'warning' => 'text-warning', 'danger' => 'text-danger'];
        $soft = ['primary' => 'fill-primary-soft', 'warning' => 'fill-warning-soft', 'danger' => 'fill-danger-soft'];
        $band = $mark === 'highlight';
        // The mark is drawn left to right by opening a clip; a clip changes no layout.
        $draw = 'expressive:[clip-path:inset(-1em)] expressive:transition-[clip-path] expressive:duration-600 expressive:ease-smooth expressive:group-data-[reveal=pending]:[clip-path:inset(-1em_100%_-1em_-1em)]';
        $svgClass = 'pointer-events-none absolute overflow-visible '.$place[$mark].' '.$ink[$color].' '.$draw;
        $pathClass = $band ? 'stroke-none '.$soft[$color] : 'fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]';
        $inner = '<span class="relative isolate inline" data-mark="'.$mark.'">'.e($text)
            .'<svg class="'.$svgClass.'" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true" focusable="false" data-part="annotation"><path d="'.$paths[$mark].'" vector-effect="non-scaling-stroke" class="'.$pathClass.'" /></svg></span>';
    } elseif ($effect === 'circle') {
        // The text once in sr-only, and a decorative ring of it (the twin of core `circleLayout`: radius 38, letters at most 0.7 of their size wide).
        $round = (float) round(2 * M_PI * 38, 2);
        $clean = trim((string) preg_replace('/\s+/u', ' ', $text));
        $ring = '';
        $fontSize = 11;
        if ($clean !== '') {
            $unit = $clean.' • ';
            $unitLength = mb_strlen($unit);
            $copies = max(1, (int) floor($round / ($unitLength * 11 * 0.7)));
            $fontSize = floor(min(11, $round / ($copies * $unitLength * 0.7)) * 10) / 10;
            $ring = str_repeat($unit, $copies);
        }
        $spin = ['none' => '', 'slow' => 'expressive:animate-spin-slow', 'normal' => 'expressive:animate-spin-slow expressive:[animation-duration:2s]'][in_array($speed, ['none', 'normal'], true) ? $speed : 'slow'];
        $pathId = IspaTech\Element\Blade\Support::id('circle');
        $inner = '<span class="sr-only" data-part="text">'.e($text).'</span>';
        if ($ring !== '') {
            $inner .= '<svg class="inline-block aspect-square h-auto max-w-full align-middle" style="width: '.max(1, (int) $size).'px" viewBox="0 0 100 100" aria-hidden="true" focusable="false" data-part="ring">'
                // The group turns around the middle of the box, not the svg itself: the box never grows and the page never gains a scroll bar.
                .'<g class="origin-[50px_50px]'.($spin !== '' ? ' '.$spin : '').'">'
                .'<path id="'.$pathId.'" d="M12 50 a38 38 0 1 1 76 0 a38 38 0 1 1 -76 0" fill="none" />'
                .'<text font-size="'.$fontSize.'" fill="currentColor"><textPath href="#'.$pathId.'" textLength="'.$round.'" lengthAdjust="spacing">'.e($ring).'</textPath></text></g></svg>';
        }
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
