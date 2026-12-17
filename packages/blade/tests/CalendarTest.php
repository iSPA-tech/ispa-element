<?php

namespace IspaTech\Element\Blade\Tests;

use IspaTech\Element\Blade\Calendar;
use PHPUnit\Framework\Attributes\DataProvider;

class CalendarTest extends TestCase
{
    /** The same cases as `packages/core/test/calendar-event.test.ts`: the file is written by the TypeScript side and both must give it back. */
    public static function fixtures(): array
    {
        $cases = json_decode((string) file_get_contents(__DIR__.'/../../contracts/fixtures/add-to-calendar.json'), true, 512, JSON_THROW_ON_ERROR);

        return array_combine(array_column($cases, 'name'), array_map(fn ($c) => [$c], $cases));
    }

    #[DataProvider('fixtures')]
    public function test_gives_the_links_and_the_file_of_the_fixture(array $case): void
    {
        $event = Calendar::event($case['input']);

        $this->assertNotNull($event);
        $this->assertSame($case['google'], Calendar::googleUrl($event));
        $this->assertSame($case['outlook'], Calendar::outlookUrl($event));
        $this->assertSame($case['ics'], Calendar::ics($event));
    }

    public function test_times(): void
    {
        $at = fn (string $start, array $more = []) => Calendar::event(['title' => 'Mass', 'start' => $start] + $more);

        $this->assertSame(['utc', '20261224T163000Z', '20261224T173000Z'], [$at('2026-12-24T23:30:00+07:00')['kind'], $at('2026-12-24T23:30:00+07:00')['start'], $at('2026-12-24T23:30:00+07:00')['end']]);
        $this->assertSame('20261224T233000Z', $at('2026-12-24T23:30:00Z')['start']);
        $this->assertSame('20261224T163000Z', $at('2026-12-24T23:30+0700')['start']);
        $this->assertSame('20261223T180000Z', $at('2026-12-24T01:00:00+07:00')['start']);
        $this->assertSame(['floating', '20261224T233000', '20261225T003000'], [$at('2026-12-24T23:30:00')['kind'], $at('2026-12-24T23:30:00')['start'], $at('2026-12-24T23:30:00')['end']]);
        $this->assertSame(['date', true, '20261231', '20270101'], [$at('2026-12-31')['kind'], $at('2026-12-31')['allDay'], $at('2026-12-31')['start'], $at('2026-12-31')['end']]);
        $this->assertSame('20260301', $at('2026-02-27', ['end' => '2026-02-28'])['end']);
        $this->assertSame('20270101', $at('2026-12-31', ['end' => '2026-12-01'])['end']);
        $this->assertSame('20260601T050000Z', $at('2026-06-01T10:00:00+07:00', ['end' => '2026-06-01T12:00:00'])['end']);
        $this->assertSame('20260601T120000', $at('2026-06-01T10:00:00', ['end' => '2026-06-01T12:00:00+09:00'])['end']);
        $this->assertSame('20260601T110000Z', $at('2026-06-01T10:00:00Z', ['end' => '2026-06-01T09:00:00Z'])['end']);
        $this->assertSame('20261227T165959Z', $at('2026-12-06T07:00:00+07:00', ['repeat' => 'weekly', 'until' => '2026-12-27'])['until']);
        $this->assertSame('', $at('2026-12-06', ['until' => '2026-12-27'])['until']);
    }

    public function test_refuses_a_missing_title_and_a_start_that_is_not_a_date(): void
    {
        $this->assertNull(Calendar::event(['title' => '', 'start' => '2026-12-24']));
        $this->assertNull(Calendar::event(['title' => 'Mass', 'start' => '24/12/2026']));
        $this->assertNull(Calendar::event(['title' => 'Mass', 'start' => '2026-02-30']));
        $this->assertNull(Calendar::event(['title' => 'Mass', 'start' => '2026-12-24T25:00:00']));
        $this->assertNull(Calendar::event(['title' => 'Mass']));
    }

    public function test_folds_at_75_octets_without_splitting_a_character(): void
    {
        $line = 'DESCRIPTION:'.str_repeat('Thánh lễ Giáng Sinh đêm ', 12);
        $folded = Calendar::fold($line);
        $parts = explode("\r\n", $folded);

        $this->assertGreaterThan(2, count($parts));
        foreach ($parts as $part) {
            $this->assertLessThanOrEqual(75, strlen($part));
            $this->assertTrue(mb_check_encoding($part, 'UTF-8'), 'a character was split');
        }
        $this->assertSame($line, str_replace("\r\n ", '', $folded));
        $this->assertSame('SHORT:line', Calendar::fold('SHORT:line'));
    }

    public function test_escapes_text_and_encodes_like_the_script(): void
    {
        $this->assertSame('a\\\\b\;c\\,d\\ne\\nf', Calendar::escape("a\\b;c,d\ne\r\nf"));
        $event = Calendar::event(['title' => "It's (a) test*!", 'start' => '2026-12-27']);
        $this->assertStringContainsString('text=It%27s%20%28a%29%20test%2A%21', Calendar::googleUrl($event));
        $this->assertStringStartsWith('data:text/calendar;charset=utf-8,BEGIN%3AVCALENDAR%0D%0A', Calendar::dataUrl($event));
    }

    public function test_the_view_renders_every_link_on_the_server(): void
    {
        $html = $this->render('<x-ispa::add-to-calendar title="Christmas Mass" start="2026-12-24T23:30:00+07:00" location="Notre-Dame" filename="mass.ics" />');
        $dom = $this->dom($html);
        $links = $dom->query('//*[@role="menuitem"]');

        $this->assertSame(['google', 'outlook', 'ics'], array_map(fn ($a) => $a->getAttribute('data-target'), iterator_to_array($links)));
        $this->assertSame('Add to calendar', trim($dom->query('//button')->item(0)->textContent));
        $this->assertStringContainsString('dates=20261224T163000Z/20261224T173000Z', html_entity_decode($links->item(0)->getAttribute('href')));
        $this->assertSame('_blank', $links->item(0)->getAttribute('target'));
        $this->assertSame('noopener', $links->item(0)->getAttribute('rel'));
        $this->assertStringContainsString('startdt=2026-12-24T16%3A30%3A00Z', $links->item(1)->getAttribute('href'));
        $this->assertStringStartsWith('data:text/calendar;charset=utf-8,BEGIN%3AVCALENDAR%0D%0A', $links->item(2)->getAttribute('href'));
        $this->assertSame('mass.ics', $links->item(2)->getAttribute('download'));
        $this->assertSame('menu', $dom->query('//ul[@role="menu"]')->item(0)->getAttribute('role'));
        // With scripts off the same links are in a plain list.
        $this->assertStringContainsString('<noscript>', $html);
    }

    public function test_the_view_leaves_out_outlook_for_a_repeating_event_and_renders_nothing_without_a_start(): void
    {
        $dom = $this->dom($this->render('<x-ispa::add-to-calendar title="Mass" start="2026-12-06T07:00:00+07:00" repeat="weekly" until="2026-12-27" />'));
        $this->assertSame(['google', 'ics'], array_map(fn ($a) => $a->getAttribute('data-target'), iterator_to_array($dom->query('//*[@role="menuitem"]'))));
        $this->assertStringContainsString('recur=RRULE%3AFREQ%3DWEEKLY', $dom->query('//*[@data-target="google"]')->item(0)->getAttribute('href'));

        $this->assertSame('', $this->render('<x-ispa::add-to-calendar title="Mass" start="soon" />'));
    }

    public function test_the_view_speaks_vietnamese_when_the_locale_is_vi(): void
    {
        app()->setLocale('vi');
        $dom = $this->dom($this->render('<x-ispa::add-to-calendar title="Lễ" start="2026-12-24" />'));

        $this->assertSame('Thêm vào lịch', trim($dom->query('//button')->item(0)->textContent));
        $this->assertSame('Apple Calendar hoặc ứng dụng khác (.ics)', trim($dom->query('//*[@data-target="ics"]')->item(0)->textContent));
    }
}
