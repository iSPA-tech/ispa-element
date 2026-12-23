<?php

namespace IspaTech\Element\Blade;

/**
 * What the `calendar` view needs: the same month grid, month shift and events by day as `packages/core/src/calendar-month.ts`.
 * A test feeds both the cases in `packages/contracts/fixtures/calendar.json`. Dates are read as written (`YYYY-MM-DD`, no timezone).
 *
 * An event is an array with `title`, `start`, and optionally `end` (the last day, inclusive), `href` and `color`.
 */
final class CalendarMonth
{
    /** The real date of the server as `YYYY-MM-DD`. */
    public static function today(): string
    {
        return date('Y-m-d');
    }

    /** @return ?array{0: int, 1: int} */
    private static function readMonth(string $text): ?array
    {
        if (! preg_match('/^(\d{4})-(\d{2})$/D', trim($text), $m)) {
            return null;
        }

        return (int) $m[2] >= 1 && (int) $m[2] <= 12 ? [(int) $m[1], (int) $m[2]] : null;
    }

    /** The `YYYY-MM-DD` at the start of a text when it names a real day, else an empty string. */
    private static function dayOf(mixed $text): string
    {
        if (! is_string($text) || ! preg_match('/^(\d{4})-(\d{2})-(\d{2})/', trim($text), $m)) {
            return '';
        }
        [$y, $mo, $d] = [(int) $m[1], (int) $m[2], (int) $m[3]];
        if ($mo < 1 || $mo > 12 || $d < 1 || $d > (int) gmdate('t', gmmktime(0, 0, 0, $mo, 1, $y))) {
            return '';
        }

        return "{$m[1]}-{$m[2]}-{$m[3]}";
    }

    /** @return array{0: int, 1: int} */
    private static function fallback(string $today): array
    {
        return self::readMonth(substr($today, 0, 7)) ?? self::readMonth(substr(self::today(), 0, 7));
    }

    /**
     * The 42 dates (six weeks) that show `$month` (`YYYY-MM`), from the `$weekStart` day (0 Sunday to 6 Saturday) on or before the 1st.
     * A month that is not one falls back to the month of `$today` (default: the real date).
     *
     * @return list<string>
     */
    public static function grid(string $month, int $weekStart = 1, ?string $today = null): array
    {
        [$year, $m] = self::readMonth($month) ?? self::fallback($today ?? self::today());
        $start = (($weekStart % 7) + 7) % 7;
        $first = gmmktime(0, 0, 0, $m, 1, $year);
        $back = ((int) gmdate('w', $first) - $start + 7) % 7;

        return array_map(fn (int $i) => gmdate('Y-m-d', $first + ($i - $back) * 86400), range(0, 41));
    }

    /** `$month` moved by `$delta` months, as `YYYY-MM`. A month that is not one counts from the month of `$today`. */
    public static function shift(string $month, int $delta, ?string $today = null): string
    {
        [$year, $m] = self::readMonth($month) ?? self::fallback($today ?? self::today());
        $total = $year * 12 + ($m - 1) + $delta;
        $y = intdiv($total, 12) - ($total < 0 && $total % 12 !== 0 ? 1 : 0);

        return sprintf('%04d-%02d', $y, $total - $y * 12 + 1);
    }

    /**
     * The page's events as the arrays the view reads: any iterable (a Collection too) of arrays, objects or models. A date object
     * becomes its text; at midnight it is an all-day date.
     *
     * @return list<array<string, mixed>>
     */
    public static function events(mixed $events): array
    {
        $out = [];
        foreach (is_iterable($events) ? $events : [] as $event) {
            $row = [];
            foreach (['title', 'start', 'end', 'href', 'color'] as $key) {
                $value = data_get($event, $key);
                $row[$key] = $value instanceof \DateTimeInterface ? $value->format($value->format('H:i') === '00:00' ? 'Y-m-d' : 'Y-m-d\TH:i') : $value;
            }
            $out[] = $row;
        }

        return $out;
    }

    /** `HH:MM` when the start has a valid time, else an empty string. */
    public static function time(array $event): string
    {
        $start = trim((string) ($event['start'] ?? ''));
        if (! preg_match('/^\d{4}-\d{2}-\d{2}[T ](\d{2}):(\d{2})/', $start, $m) || (int) $m[1] > 23 || (int) $m[2] > 59 || self::dayOf($start) === '') {
            return '';
        }

        return "{$m[1]}:{$m[2]}";
    }

    /**
     * The events on each of `$dates`. An event with an `end` after its start is on every day it covers; one with no title or a start
     * that is not a date is dropped. A day lists all-day events first (no time), then by time, then by title. Days with no event are left out.
     *
     * @param  list<array<string, mixed>>  $events
     * @param  list<string>  $dates
     * @return array<string, list<array<string, mixed>>>
     */
    public static function eventsByDay(array $events, array $dates): array
    {
        $rows = [];
        foreach ($events as $event) {
            $title = is_array($event) && is_string($event['title'] ?? null) ? trim($event['title']) : '';
            $from = is_array($event) ? self::dayOf($event['start'] ?? null) : '';
            if ($title === '' || $from === '') {
                continue;
            }
            $last = self::dayOf($event['end'] ?? null);
            $rows[] = ['event' => $event, 'from' => $from, 'to' => $last > $from ? $last : $from, 'time' => self::time($event), 'title' => $title];
        }
        $out = [];
        foreach ($dates as $date) {
            $hits = array_values(array_filter($rows, fn ($r) => $r['from'] <= $date && $date <= $r['to']));
            if ($hits === []) {
                continue;
            }
            // usort is stable since PHP 8.0, as Array.prototype.sort is in JavaScript.
            usort($hits, fn ($a, $b) => strcmp($a['time'], $b['time']) ?: strcmp($a['title'], $b['title']));
            $out[$date] = array_map(fn ($r) => $r['event'], $hits);
        }

        return $out;
    }
}
