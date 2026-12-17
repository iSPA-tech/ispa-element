<?php

namespace IspaTech\Element\Blade\Tests;

use IspaTech\Element\Blade\CalendarMonth;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase as Base;

/** The same cases as `packages/core/test/calendar-month.test.ts`: both read `packages/contracts/fixtures/calendar.json`. */
class CalendarMonthTest extends Base
{
    private static function fixture(): array
    {
        return json_decode((string) file_get_contents(__DIR__.'/../../contracts/fixtures/calendar.json'), true, 512, JSON_THROW_ON_ERROR);
    }

    private static function named(string $key): array
    {
        return array_combine(array_column(self::fixture()[$key], 'name'), array_map(fn ($c) => [$c], self::fixture()[$key]));
    }

    public static function grids(): array
    {
        return self::named('grids');
    }

    public static function events(): array
    {
        return self::named('events');
    }

    #[DataProvider('grids')]
    public function test_grid_has_42_dates_from_the_week_start(array $case): void
    {
        $grid = CalendarMonth::grid($case['month'], $case['weekStart'], $case['today'] ?? null);

        $this->assertCount(42, $grid);
        $this->assertSame([$case['first'], $case['last']], [$grid[0], $grid[41]]);
    }

    public function test_shift_months(): void
    {
        foreach (self::fixture()['shifts'] as $case) {
            $this->assertSame($case['expected'], CalendarMonth::shift($case['month'], $case['delta'], $case['today'] ?? null), "{$case['month']} by {$case['delta']}");
        }
    }

    public function test_time_of_an_event(): void
    {
        foreach (self::fixture()['times'] as $case) {
            $this->assertSame($case['time'], CalendarMonth::time(['start' => $case['start']]), $case['start']);
        }
    }

    #[DataProvider('events')]
    public function test_events_by_day_match_the_fixture(array $case): void
    {
        $out = CalendarMonth::eventsByDay($case['events'], CalendarMonth::grid($case['month'], $case['weekStart']));

        $this->assertSame($case['expected'], array_map(fn ($list) => array_column($list, 'title'), $out));
    }

    public function test_events_keep_their_href_and_color(): void
    {
        $event = ['title' => 'Mass', 'start' => '2026-12-24T23:30', 'href' => '/mass', 'color' => '#81300e'];

        $this->assertSame(['2026-12-24' => [$event]], CalendarMonth::eventsByDay([$event], ['2026-12-24']));
    }
}
