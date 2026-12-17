<?php

namespace IspaTech\Element\Blade;

/**
 * What the `add-to-calendar` view needs: the same event reading, links and `.ics` file as `packages/core/src/calendar-event.ts`.
 * A test feeds both the cases in `packages/contracts/fixtures/add-to-calendar.json`, and they must agree to the byte.
 *
 * An event is the array `event()` returns: `title`, `allDay`, `kind` (`date`, `utc` or `floating`), `start`, `end`, `location`,
 * `description`, `repeat` and `until`. The stamps are compact: `20261224`, `20261224T163000Z` or `20261224T233000`.
 */
final class Calendar
{
    private const REPEATS = ['daily' => 'DAILY', 'weekly' => 'WEEKLY', 'monthly' => 'MONTHLY', 'yearly' => 'YEARLY'];

    private const PATTERN = '/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/iD';

    private const DAY = 86400;

    /** @return ?array{y: int, m: int, d: int, hour: int, minute: int, second: int, hasTime: bool, offset: ?int} */
    private static function parse(?string $text): ?array
    {
        if (! preg_match(self::PATTERN, self::trim((string) $text), $m)) {
            return null;
        }
        [$y, $mo, $d] = [(int) $m[1], (int) $m[2], (int) $m[3]];
        $hasTime = isset($m[4]) && $m[4] !== '';
        [$hour, $minute, $second] = [(int) ($m[4] ?? 0), (int) ($m[5] ?? 0), (int) ($m[6] ?? 0)];
        if ($mo < 1 || $mo > 12 || $d < 1 || $hour > 23 || $minute > 59 || $second > 59 || $d > (int) gmdate('t', gmmktime(0, 0, 0, $mo, 1, $y))) {
            return null;
        }
        $offset = null;
        if (isset($m[7]) && $m[7] !== '') {
            if (strtoupper($m[7]) === 'Z') {
                $offset = 0;
            } else {
                $digits = str_replace(':', '', $m[7]);
                $offset = ($digits[0] === '-' ? -1 : 1) * ((int) substr($digits, 1, 2) * 3600 + (int) substr($digits, 3, 2) * 60);
            }
        }

        return ['y' => $y, 'm' => $mo, 'd' => $d, 'hour' => $hour, 'minute' => $minute, 'second' => $second, 'hasTime' => $hasTime, 'offset' => $offset];
    }

    /** Seconds since 1970 as if the fields were UTC. The offset is applied by the caller. */
    private static function clock(array $p, bool $time = true): int
    {
        return gmmktime($time ? $p['hour'] : 0, $time ? $p['minute'] : 0, $time ? $p['second'] : 0, $p['m'], $p['d'], $p['y']);
    }

    private static function stamp(int $seconds, string $part, bool $zulu): string
    {
        return $part === 'date' ? gmdate('Ymd', $seconds) : gmdate('Ymd\THis', $seconds).($zulu ? 'Z' : '');
    }

    /** Trim like `String.prototype.trim`: any Unicode white space. */
    private static function trim(string $text): string
    {
        return (string) preg_replace('/^[\s\x{FEFF}]+|[\s\x{FEFF}]+$/u', '', $text);
    }

    /**
     * Normalise the input (`title`, `start`, and optionally `end`, `location`, `description`, `url`, `repeat`, `until`).
     * Null when there is no title or the start is not an ISO date or date-time. The rules are in the contract.
     *
     * @return ?array{title: string, allDay: bool, kind: string, start: string, end: string, location: string, description: string, repeat: string, until: string}
     */
    public static function event(array $input): ?array
    {
        $title = self::trim((string) ($input['title'] ?? ''));
        $s = self::parse((string) ($input['start'] ?? ''));
        if ($title === '' || $s === null) {
            return null;
        }
        $e = self::parse((string) ($input['end'] ?? ''));
        $repeat = isset(self::REPEATS[(string) ($input['repeat'] ?? '')]) ? (string) $input['repeat'] : 'none';
        $u = $repeat === 'none' ? null : self::parse((string) ($input['until'] ?? ''));
        $url = self::trim((string) ($input['url'] ?? ''));
        $description = implode("\n", array_filter([self::trim((string) ($input['description'] ?? '')), $url], fn ($part) => $part !== ''));
        $base = ['title' => $title, 'location' => self::trim((string) ($input['location'] ?? '')), 'description' => $description, 'repeat' => $repeat];

        if (! $s['hasTime']) {
            $first = self::clock($s);
            $last = $e !== null ? max(self::clock($e, false), $first) : $first;

            return $base + ['allDay' => true, 'kind' => 'date', 'start' => self::stamp($first, 'date', false), 'end' => self::stamp($last + self::DAY, 'date', false), 'until' => $u !== null ? self::stamp(self::clock($u, false), 'date', false) : ''];
        }
        $fixed = $s['offset'] !== null;
        $shift = $s['offset'] ?? 0;
        $first = self::clock($s) - $shift;
        $last = $first + 3600;
        if ($e !== null) {
            $candidate = self::clock($e, $e['hasTime']) - ($fixed ? ($e['hasTime'] ? ($e['offset'] ?? $shift) : $shift) : 0);
            if ($candidate > $first) {
                $last = $candidate;
            }
        }
        $closing = $u !== null ? self::clock($u, false) + self::DAY - 1 - $shift : 0;

        return $base + [
            'allDay' => false,
            'kind' => $fixed ? 'utc' : 'floating',
            'start' => self::stamp($first, 'time', $fixed),
            'end' => self::stamp($last, 'time', $fixed),
            'until' => $u !== null ? self::stamp($closing, 'time', $fixed) : '',
        ];
    }

    /** `FREQ=WEEKLY;UNTIL=…` for a repeating event, or an empty string. */
    public static function rule(array $e): string
    {
        return $e['repeat'] === 'none' ? '' : 'FREQ='.self::REPEATS[$e['repeat']].($e['until'] !== '' ? ';UNTIL='.$e['until'] : '');
    }

    public static function googleUrl(array $e): string
    {
        $query = ['action=TEMPLATE', 'text='.rawurlencode($e['title']), "dates={$e['start']}/{$e['end']}"];
        if ($e['description'] !== '') {
            $query[] = 'details='.rawurlencode($e['description']);
        }
        if ($e['location'] !== '') {
            $query[] = 'location='.rawurlencode($e['location']);
        }
        if ($e['repeat'] !== 'none') {
            $query[] = 'recur='.rawurlencode('RRULE:'.self::rule($e));
        }

        return 'https://calendar.google.com/calendar/render?'.implode('&', $query);
    }

    /** `20261224T163000Z` to `2026-12-24T16:30:00Z`; `20261224` to `2026-12-24`. */
    private static function iso(string $compact): string
    {
        return (string) preg_replace_callback('/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2}))?(Z?)$/', fn ($m) => ($m[4] ?? '') === '' ? "{$m[1]}-{$m[2]}-{$m[3]}" : "{$m[1]}-{$m[2]}-{$m[3]}T{$m[4]}:{$m[5]}:{$m[6]}{$m[7]}", $compact);
    }

    /** The Outlook.com link, or null for a repeating event: that link cannot repeat. */
    public static function outlookUrl(array $e): ?string
    {
        if ($e['repeat'] !== 'none') {
            return null;
        }
        $query = ['path=%2Fcalendar%2Faction%2Fcompose', 'rru=addevent', 'subject='.rawurlencode($e['title']), 'startdt='.rawurlencode(self::iso($e['start'])), 'enddt='.rawurlencode(self::iso($e['end']))];
        if ($e['description'] !== '') {
            $query[] = 'body='.rawurlencode($e['description']);
        }
        if ($e['location'] !== '') {
            $query[] = 'location='.rawurlencode($e['location']);
        }
        if ($e['allDay']) {
            $query[] = 'allday=true';
        }

        return 'https://outlook.live.com/calendar/0/action/compose?'.implode('&', $query);
    }

    /** 32-bit FNV-1a of the bytes of `$text`, as 8 hex digits. */
    private static function fnv(string $text, int $seed): string
    {
        $h = $seed;
        foreach (unpack('C*', $text) ?: [] as $byte) {
            $h = (($h ^ $byte) * 16777619) & 0xFFFFFFFF;
        }

        return sprintf('%08x', $h);
    }

    /** TEXT values: backslash, semicolon, comma and line breaks are escaped. */
    public static function escape(string $text): string
    {
        return (string) preg_replace('/\r\n|\r|\n/', '\\n', str_replace(['\\', ';', ','], ['\\\\', '\;', '\\,'], $text));
    }

    /** Fold a content line at 75 octets (the first line) and 74 octets after a leading space. A UTF-8 sequence is never split. */
    public static function fold(string $line): string
    {
        $chars = preg_split('//u', $line, -1, PREG_SPLIT_NO_EMPTY) ?: str_split($line);
        $lines = [];
        $current = '';
        $size = 0;
        foreach ($chars as $char) {
            $bytes = strlen($char);
            if ($size + $bytes > 75 - (count($lines) > 0 ? 1 : 0)) {
                $lines[] = $current;
                $current = '';
                $size = 0;
            }
            $current .= $char;
            $size += $bytes;
        }
        $lines[] = $current;

        return implode("\r\n", array_map(fn ($l, $i) => $i === 0 ? $l : " {$l}", $lines, array_keys($lines)));
    }

    /** The `.ics` file: CRLF line ends, `DTSTAMP` the start in UTC, `UID` a hash of the title and the start. */
    public static function ics(array $e): string
    {
        $date = $e['kind'] === 'date';
        $stamp = $date ? $e['start'].'T000000Z' : ($e['kind'] === 'utc' ? $e['start'] : $e['start'].'Z');
        $key = $e['title']."\n".$e['start'];
        $lines = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//iSPA//Element//EN',
            'CALSCALE:GREGORIAN',
            'BEGIN:VEVENT',
            'UID:'.self::fnv($key, 0x811C9DC5).self::fnv($key, 0x9747B28C).'@ispa-element',
            "DTSTAMP:{$stamp}",
            $date ? "DTSTART;VALUE=DATE:{$e['start']}" : "DTSTART:{$e['start']}",
            $date ? "DTEND;VALUE=DATE:{$e['end']}" : "DTEND:{$e['end']}",
        ];
        $rule = self::rule($e);
        if ($rule !== '') {
            $lines[] = "RRULE:{$rule}";
        }
        $lines[] = 'SUMMARY:'.self::escape($e['title']);
        if ($e['description'] !== '') {
            $lines[] = 'DESCRIPTION:'.self::escape($e['description']);
        }
        if ($e['location'] !== '') {
            $lines[] = 'LOCATION:'.self::escape($e['location']);
        }
        array_push($lines, 'END:VEVENT', 'END:VCALENDAR');

        return implode("\r\n", array_map(self::fold(...), $lines))."\r\n";
    }

    /** The file as a `data:` link: it needs no server and works with the `download` attribute. */
    public static function dataUrl(array $e): string
    {
        return 'data:text/calendar;charset=utf-8,'.rawurlencode(self::ics($e));
    }
}
