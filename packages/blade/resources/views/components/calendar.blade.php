{{--
  What it does: A month view of events with a fixed six-row grid, previous, next and today, and optional date selection from the keyboard.
  How to use it: props month, events, weekStart, selectable, selected, maxEvents, today, monthParam; slot header-extra; events (DOM) calendar-select and calendar-month.
  `month` is `YYYY-MM` (empty: the month of `today`). `events` is a list (or a Collection) of arrays, objects or models with `title`, `start` (`YYYY-MM-DD`, optionally `T` or a space and `HH:MM`), and optionally `end` (the last
  day, inclusive), `href` and `color` (a hex colour for the dot). The whole month is rendered on the server and previous, next and today are plain links that keep the other query
  parameters and set `?month=YYYY-MM` (the name is `monthParam`), so it works with no script. Below `md` the cells show dots and a list of the days with events sits under the grid.
  The Alpine data `ispaCalendar` adds the keyboard when `selectable` and raises `calendar-select` (`detail.date`) and `calendar-month` (`detail.month`, cancellable).
  Deviations from the Vue twin: no `day` slot, no `event-click` (a title is a link or plain text), and no v-model: the page reads `calendar-select` or sets `?month=` itself.
  Footprint: fluid, height fixed by six week rows: each row is h-12 below md and at least min-h-36 from md up; the list of days below md is extra and sits under the grid.
  Needs: none.
  Vue twin: i-calendar.
--}}
@props([
    'month' => '',
    'events' => [],
    'weekStart' => 1,
    'selectable' => false,
    'selected' => '',
    'maxEvents' => 3,
    'today' => '',
    'monthParam' => 'month',
])
@php
    use IspaTech\Element\Blade\CalendarMonth;
    use IspaTech\Element\Blade\Support;
    use Illuminate\Support\Carbon;

    $selectable = filter_var($selectable, FILTER_VALIDATE_BOOLEAN);
    $weekStart = (int) $weekStart;
    $maxEvents = max(0, (int) $maxEvents);
    $todayDate = preg_match('/^\d{4}-\d{2}-\d{2}$/D', (string) $today) ? (string) $today : CalendarMonth::today();
    $monthKey = preg_match('/^\d{4}-(0[1-9]|1[0-2])$/D', (string) $month) ? (string) $month : substr($todayDate, 0, 7);
    $dates = CalendarMonth::grid($monthKey, $weekStart, $todayDate);
    $byDay = CalendarMonth::eventsByDay(CalendarMonth::events($events), $dates);
    $locale = app()->getLocale();
    $on = fn (string $date) => Carbon::createFromFormat('!Y-m-d', $date, 'UTC')->locale($locale);
    $title = $on($monthKey.'-01')->translatedFormat('F Y');
    $inMonth = fn (string $date) => str_starts_with($date, $monthKey);
    $link = fn (string $m) => request()->fullUrlWithQuery([$monthParam => $m]);
    $uid = Support::id('calendar');
    $agenda = array_values(array_filter($dates, fn ($d) => $inMonth($d) && isset($byDay[$d])));
    $stop = collect([$selected, $todayDate])->first(fn ($d) => $d && $inMonth((string) $d) && in_array($d, $dates, true)) ?? $monthKey.'-01';
    $hex = fn ($c) => preg_match('/^#([0-9a-f]{3}|[0-9a-f]{6})$/iD', trim((string) $c)) ? trim((string) $c) : null;
    $nav = 'inline-flex size-11 items-center justify-center rounded-md text-ink-muted hover:bg-surface-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
    // One event: a link with `href`, plain text otherwise. The colour only paints the dot.
    $event = function (array $e, string $size) use ($hex): string {
        $href = Support::safeHref($e['href'] ?? null);
        $color = $hex($e['color'] ?? null);
        $time = CalendarMonth::time($e);
        $tag = $href ? 'a' : 'span';
        $attrs = $href ? ' href="'.e($href).'"' : '';
        $class = 'flex min-h-6 w-full min-w-0 items-center text-start text-ink '.$size.($href ? ' hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus' : '');
        $dot = '<span data-part="dot" class="size-2 shrink-0 rounded-full'.($color ? '' : ' bg-primary').'"'.($color ? ' style="background-color: '.e($color).'"' : '').' aria-hidden="true"></span>';
        $when = $time !== '' ? '<time class="shrink-0 text-ink-muted">'.e($time).'</time>' : '';

        return "<{$tag} data-part=\"event\"{$attrs} class=\"{$class}\">{$dot}{$when}<span data-part=\"event-title\" class=\"min-w-0 truncate text-ink\" title=\"".e((string) $e['title'])."\">".e((string) $e['title'])."</span></{$tag}>";
    };
@endphp
<div {{ $attributes->class('i-calendar w-full text-ink')->merge(['x-data' => 'ispaCalendar()', 'data-month' => $monthKey, 'data-week-start' => ((($weekStart % 7) + 7) % 7), 'data-href' => $link('__MONTH__')]) }}>
    <header data-part="header" class="mb-3 flex flex-wrap items-center gap-2">
        <h2 data-part="title" class="me-auto text-base font-semibold text-ink" aria-live="polite">{{ $title }}</h2>
        {{ $headerExtra ?? '' }}
        <div data-part="nav" class="flex items-center gap-1">
            <a href="{{ $link(CalendarMonth::shift($monthKey, -1)) }}" data-month="{{ CalendarMonth::shift($monthKey, -1) }}" class="{{ $nav }}" aria-label="{{ __('ispa-element::element.calendar.previous') }}">
                <svg class="size-5 rtl:-scale-x-100" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M11.78 5.22a.75.75 0 010 1.06L8.06 10l3.72 3.72a.75.75 0 11-1.06 1.06l-4.25-4.25a.75.75 0 010-1.06l4.25-4.25a.75.75 0 011.06 0z" clip-rule="evenodd" /></svg>
            </a>
            <a href="{{ $link(substr($todayDate, 0, 7)) }}" data-month="{{ substr($todayDate, 0, 7) }}" class="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-ink hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">{{ __('ispa-element::element.calendar.today') }}</a>
            <a href="{{ $link(CalendarMonth::shift($monthKey, 1)) }}" data-month="{{ CalendarMonth::shift($monthKey, 1) }}" class="{{ $nav }}" aria-label="{{ __('ispa-element::element.calendar.next') }}">
                <svg class="size-5 rtl:-scale-x-100" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M8.22 5.22a.75.75 0 011.06 0l4.25 4.25a.75.75 0 010 1.06l-4.25 4.25a.75.75 0 01-1.06-1.06L11.94 10 8.22 6.28a.75.75 0 010-1.06z" clip-rule="evenodd" /></svg>
            </a>
        </div>
    </header>

    <table data-part="grid" class="w-full table-fixed border-separate border-spacing-0 overflow-hidden rounded-lg bg-surface inset-ring inset-ring-border" @if ($selectable) role="grid" @endif>
        <caption class="sr-only">{{ $title }}</caption>
        <thead>
            <tr>
@foreach (array_slice($dates, 0, 7) as $date)
                <th scope="col" data-part="weekday" class="border-b border-border bg-surface-sunken py-2 text-center text-xs font-semibold text-ink-muted"><abbr title="{{ $on($date)->translatedFormat('l') }}" class="no-underline">{{ $on($date)->translatedFormat('D') }}</abbr></th>
@endforeach
            </tr>
        </thead>
        <tbody>
@foreach (array_chunk($dates, 7) as $week)
            <tr>
@foreach ($week as $date)
@php
    $isToday = $date === $todayDate;
    $number = (string) (int) substr($date, 8);
    $list = $byDay[$date] ?? [];
    $more = max(0, count($list) - $maxEvents);
@endphp
                <td data-part="day" data-date="{{ $date }}" @unless ($inMonth($date)) data-outside="true" @endunless class="relative min-w-0 border-b border-e border-border p-0 align-top last:border-e-0 data-[outside=true]:bg-surface-sunken">
                    <div class="flex h-12 flex-col items-center gap-0.5 p-1 md:h-auto md:min-h-36 md:items-stretch md:gap-1 md:p-2">
@if ($selectable)
                        <button type="button" data-part="date" data-date="{{ $date }}" @if ($isToday) data-today="true" aria-current="date" @endif tabindex="{{ $date === $stop ? 0 : -1 }}" aria-label="{{ $on($date)->translatedFormat('l, j F Y') }}" aria-pressed="{{ $selected === $date ? 'true' : 'false' }}" class="inline-flex size-7 shrink-0 items-center justify-center self-center rounded-full text-sm text-ink after:absolute after:inset-0 hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus aria-pressed:inset-ring-2 aria-pressed:inset-ring-primary aria-pressed:font-semibold data-[today=true]:bg-primary data-[today=true]:font-semibold data-[today=true]:text-on-primary md:self-start {{ $inMonth($date) ? '' : 'text-ink-muted' }}">{{ $number }}</button>
@else
                        <span data-part="date" @if ($isToday) aria-current="date" @endif class="inline-flex size-7 shrink-0 items-center justify-center self-center rounded-full text-sm text-ink md:self-start {{ $inMonth($date) ? '' : 'text-ink-muted' }} {{ $isToday ? 'bg-primary font-semibold text-on-primary' : '' }}"><time datetime="{{ $date }}">{{ $number }}</time></span>
@endif
@if ($list !== [])
                        <div class="flex gap-0.5 md:hidden" aria-hidden="true" data-part="dots">
@foreach (array_slice($list, 0, 3) as $e)
@php $dotColor = $hex($e['color'] ?? null); @endphp
                            <span class="size-1.5 rounded-full {{ $dotColor ? '' : 'bg-primary' }}" @if ($dotColor) style="background-color: {{ $dotColor }}" @endif></span>
@endforeach
                        </div>
                        <ul class="relative z-10 m-0 hidden min-w-0 list-none gap-0.5 p-0 md:grid" data-part="events">
@foreach (array_slice($list, 0, $maxEvents) as $e)
                            <li class="min-w-0">{!! $event($e, 'gap-1 rounded px-1 text-xs') !!}</li>
@endforeach
@if ($more > 0)
                            <li class="min-w-0">
                                <details class="group/more">
                                    <summary data-part="more" class="relative block w-fit cursor-pointer rounded px-1 text-start text-xs text-ink-muted after:absolute after:inset-x-0 after:top-0 after:-bottom-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus group-open/more:after:bottom-0">{{ str_replace('{count}', (string) $more, __('ispa-element::element.calendar.more')) }}</summary>
                                    <ul class="m-0 mt-0.5 grid list-none gap-0.5 p-0">
@foreach (array_slice($list, $maxEvents) as $e)
                                        <li class="min-w-0">{!! $event($e, 'gap-1 rounded px-1 text-xs') !!}</li>
@endforeach
                                    </ul>
                                </details>
                            </li>
@endif
                        </ul>
@endif
                    </div>
                </td>
@endforeach
            </tr>
@endforeach
        </tbody>
    </table>

    <section data-part="agenda" class="mt-4 md:hidden" aria-labelledby="{{ $uid }}-agenda">
        <h3 id="{{ $uid }}-agenda" class="mb-2 text-sm font-semibold text-ink">{{ __('ispa-element::element.calendar.agenda') }}</h3>
@if ($agenda !== [])
        <ol class="m-0 list-none divide-y divide-border p-0">
@foreach ($agenda as $date)
            <li class="flex gap-3 py-2">
                <time datetime="{{ $date }}" class="w-16 shrink-0 text-sm font-medium text-ink">{{ $on($date)->translatedFormat('D j') }}</time>
                <ul class="m-0 grid min-w-0 flex-1 list-none gap-1 p-0">
@foreach ($byDay[$date] as $e)
                    <li class="min-w-0">{!! $event($e, 'gap-2 rounded text-sm') !!}</li>
@endforeach
                </ul>
            </li>
@endforeach
        </ol>
@else
        <p class="m-0 text-sm text-ink-muted">{{ __('ispa-element::element.calendar.empty') }}</p>
@endif
    </section>
</div>
