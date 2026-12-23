<?php

namespace IspaTech\Element\Blade\Tests;

use DOMXPath;

/** The `calendar` view: the fixed grid, the links that need no script, the agenda, the keyboard markup and the strings. */
class CalendarViewTest extends TestCase
{
    private function page(string $attributes = '', string $events = "[['title' => 'Christmas Mass', 'start' => '2026-12-24T23:30', 'href' => '/mass']]"): DOMXPath
    {
        return $this->parse(\sprintf('<x-ispa::calendar month="2026-12" today="2026-12-18" :events="%s" %s />', $events, $attributes));
    }

    private function parse(string $blade): DOMXPath
    {
        return $this->dom($this->render($blade));
    }

    private function text(DOMXPath $dom, string $query): string
    {
        return trim((string) $dom->query($query)->item(0)?->textContent);
    }

    public function test_renders_the_month_in_six_rows_from_monday(): void
    {
        $dom = $this->page();

        $this->assertSame('December 2026', $this->text($dom, '//*[@data-part="title"]'));
        $this->assertSame('December 2026', $this->text($dom, '//caption'));
        $this->assertSame(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], array_map(fn ($n) => trim($n->textContent), iterator_to_array($dom->query('//th[@scope="col"]'))));
        $this->assertSame('Monday', $dom->query('//th[1]/abbr')->item(0)->getAttribute('title'));
        $this->assertSame(6, $dom->query('//tbody/tr')->length);
        $this->assertSame(42, $dom->query('//tbody/td | //tbody/tr/td')->length);
        $this->assertSame('2026-11-30', $dom->query('//tbody//td')->item(0)->getAttribute('data-date'));
        $this->assertSame('2027-01-10', $dom->query('//tbody//td')->item(41)->getAttribute('data-date'));
    }

    public function test_keeps_six_rows_for_a_short_month_and_honours_week_start(): void
    {
        $dom = $this->parse('<x-ispa::calendar month="2021-02" :week-start="0" today="2021-02-10" />');

        $this->assertSame(6, $dom->query('//tbody/tr')->length);
        $this->assertSame('Sun', $this->text($dom, '//th[1]'));
        $this->assertSame('2021-01-31', $dom->query('//tbody//td')->item(0)->getAttribute('data-date'));
    }

    public function test_previous_next_and_today_are_links_that_keep_the_other_query_parameters(): void
    {
        $this->app['request'] = \Illuminate\Http\Request::create('/schedule', 'GET', ['room' => 'a b', 'month' => '2026-03']);
        $dom = $this->page();
        $links = $dom->query('//*[@data-part="nav"]/a');

        $this->assertSame(3, $links->length);
        $this->assertSame('Previous month', $links->item(0)->getAttribute('aria-label'));
        $this->assertSame('Next month', $links->item(2)->getAttribute('aria-label'));
        $this->assertSame('Today', trim($links->item(1)->textContent));
        $this->assertSame('http://localhost/schedule?room=a%20b&month=2026-11', $links->item(0)->getAttribute('href'));
        $this->assertSame('http://localhost/schedule?room=a%20b&month=2026-12', $links->item(1)->getAttribute('href'));
        $this->assertSame('http://localhost/schedule?room=a%20b&month=2027-01', $links->item(2)->getAttribute('href'));
        $this->assertSame('2027-01', $links->item(2)->getAttribute('data-month'));
    }

    public function test_month_param_names_the_query_parameter(): void
    {
        $dom = $this->page('month-param="m"');

        $this->assertStringContainsString('?m=2027-01', $dom->query('//*[@data-part="nav"]/a')->item(2)->getAttribute('href'));
    }

    public function test_an_empty_month_is_the_month_of_today(): void
    {
        $dom = $this->parse('<x-ispa::calendar today="2026-12-18" />');

        $this->assertSame('December 2026', $this->text($dom, '//*[@data-part="title"]'));
    }

    public function test_marks_today_and_mutes_other_months(): void
    {
        $dom = $this->page();

        $this->assertSame(1, $dom->query('//*[@aria-current="date"]')->length);
        $this->assertSame(1, $dom->query('//td[@data-date="2026-12-18"]//*[@aria-current="date"]')->length);
        $this->assertSame('true', $dom->query('//td[@data-date="2026-11-30"]')->item(0)->getAttribute('data-outside'));
        $this->assertFalse($dom->query('//td[@data-date="2026-12-01"]')->item(0)->hasAttribute('data-outside'));
    }

    public function test_caps_the_titles_of_a_day_and_orders_them(): void
    {
        $events = "[['title' => 'Vigil', 'start' => '2026-12-28T21:00'], ['title' => 'Council', 'start' => '2026-12-28'], ['title' => 'Rosary', 'start' => '2026-12-28T06:00'], ['title' => 'Choir', 'start' => '2026-12-28T19:00'], ['title' => 'Retreat', 'start' => '2026-12-28', 'end' => '2026-12-29']]";
        $dom = $this->page('', $events);
        $cell = '//td[@data-date="2026-12-28"]';
        $titles = fn (string $date) => array_map(fn ($n) => $n->textContent, iterator_to_array($dom->query('//td[@data-date="'.$date.'"]//*[@data-part="events"]/li/*[@data-part="event"]')));

        $this->assertSame(['Council', 'Retreat', '06:00Rosary'], $titles('2026-12-28'));
        // "+N more" opens the rest of the day, with no script.
        $this->assertSame('+2 more', $this->text($dom, $cell.'//details[not(@open)]/summary[@data-part="more"]'));
        $this->assertSame(['Choir', 'Vigil'], array_map(fn ($n) => $n->textContent, iterator_to_array($dom->query($cell.'//details//*[@data-part="event-title"]'))));
        $this->assertSame(0, $dom->query('//td[@data-date="2026-12-29"]//details')->length);
        $this->assertSame(['Retreat'], $titles('2026-12-29'));
        $this->assertSame('06:00', $this->text($dom, $cell.'//*[@data-part="events"]//time'));
    }

    public function test_title_is_a_link_with_href_and_the_dot_colour_is_checked(): void
    {
        $events = "[['title' => 'Mass', 'start' => '2026-12-24', 'href' => '/mass', 'color' => '#81300e'], ['title' => 'Choir', 'start' => '2026-12-24', 'color' => 'red'], ['title' => 'Bad', 'start' => '2026-12-24', 'href' => 'javascript:alert(1)']]";
        $dom = $this->page('', $events);
        $cell = '//td[@data-date="2026-12-24"]//*[@data-part="events"]';

        $this->assertSame('/mass', $dom->query($cell.'//a')->item(0)->getAttribute('href'));
        $this->assertSame(1, $dom->query($cell.'//a')->length);
        // All-day events are ordered by title: Bad, Choir, Mass.
        $dots = $dom->query($cell.'//*[@data-part="dot"]');
        $this->assertSame('', $dots->item(1)->getAttribute('style'));
        $this->assertStringContainsString('bg-primary', $dots->item(1)->getAttribute('class'));
        $this->assertStringContainsString('#81300e', $dots->item(2)->getAttribute('style'));
        $this->assertStringNotContainsString('bg-primary', $dots->item(2)->getAttribute('class'));
    }

    public function test_an_address_that_runs_code_is_not_a_link(): void
    {
        $html = $this->render('<x-ispa::calendar month="2026-12" :events="$events" />', ['events' => [
            ['title' => 'A', 'start' => '2026-12-24', 'href' => "java\tscript:alert(1)"],
            ['title' => 'B', 'start' => '2026-12-24', 'href' => "\x01javascript:alert(1)"],
        ]]);

        $this->assertSame(0, $this->dom($html)->query('//a[@data-part="event"]')->length);
    }

    public function test_events_can_be_a_collection_of_objects_with_dates(): void
    {
        $html = $this->render('<x-ispa::calendar month="2026-12" :events="$events" />', ['events' => collect([
            (object) ['title' => 'Mass', 'start' => new \DateTimeImmutable('2026-12-24 23:30')],
            (object) ['title' => 'Retreat', 'start' => new \DateTimeImmutable('2026-12-28'), 'end' => new \DateTimeImmutable('2026-12-29')],
        ])]);
        $dom = $this->dom($html);

        $this->assertSame('23:30', $this->text($dom, '//td[@data-date="2026-12-24"]//time[not(@datetime)]'));
        $this->assertSame(1, $dom->query('//td[@data-date="2026-12-29"]//*[@data-part="event"]')->length);
        $this->assertSame(0, $dom->query('//td[@data-date="2026-12-28"]//*[@data-part="events"]//time')->length);
    }

    public function test_escapes_titles(): void
    {
        $html = $this->render('<x-ispa::calendar month="2026-12" :events="[[\'title\' => \'<b>x</b> & y\', \'start\' => \'2026-12-02\']]" />');

        $this->assertStringNotContainsString('<b>x</b>', $html);
        $this->assertStringContainsString('&lt;b&gt;x&lt;/b&gt; &amp; y', $html);
    }

    public function test_lists_the_days_with_events_for_small_screens(): void
    {
        $dom = $this->page('', "[['title' => 'Mass', 'start' => '2026-12-24T23:30', 'href' => '/mass'], ['title' => 'Retreat', 'start' => '2026-12-28', 'end' => '2026-12-29'], ['title' => 'Muted', 'start' => '2026-11-30']]");
        $agenda = '//*[@data-part="agenda"]';

        $this->assertStringContainsString('md:hidden', $dom->query($agenda)->item(0)->getAttribute('class'));
        $this->assertSame('Events this month', $this->text($dom, $agenda.'//h3'));
        $this->assertSame(['2026-12-24', '2026-12-28', '2026-12-29'], array_map(fn ($n) => $n->getAttribute('datetime'), iterator_to_array($dom->query($agenda.'//ol/li/time'))));
        $this->assertSame('/mass', $dom->query($agenda.'//a')->item(0)->getAttribute('href'));
        $this->assertSame('Thu 24', $this->text($dom, $agenda.'//ol/li[1]/time'));

        $empty = $this->parse('<x-ispa::calendar month="2026-12" today="2026-12-18" />');
        $this->assertSame('No events this month', $this->text($empty, $agenda.'//p'));
    }

    public function test_dates_are_plain_unless_selectable(): void
    {
        $plain = $this->page();
        $this->assertSame(0, $plain->query('//button[@data-part="date"]')->length);
        $this->assertFalse($plain->query('//table')->item(0)->hasAttribute('role'));

        $dom = $this->page('selectable selected="2026-12-09"');
        $this->assertSame('grid', $dom->query('//table')->item(0)->getAttribute('role'));
        $this->assertSame(42, $dom->query('//button[@data-part="date"]')->length);
        $this->assertSame(['2026-12-09'], array_map(fn ($n) => $n->getAttribute('data-date'), iterator_to_array($dom->query('//button[@aria-pressed="true"]'))));
        // One tab stop: the selected date.
        $this->assertSame(['2026-12-09'], array_map(fn ($n) => $n->getAttribute('data-date'), iterator_to_array($dom->query('//button[@tabindex="0"]'))));
        $this->assertSame('date', $dom->query('//button[@data-date="2026-12-18"]')->item(0)->getAttribute('aria-current'));
        $this->assertSame('Friday, 18 December 2026', $dom->query('//button[@data-date="2026-12-18"]')->item(0)->getAttribute('aria-label'));
    }

    public function test_tab_stop_is_today_when_nothing_is_selected_and_the_first_of_another_month(): void
    {
        $today = $this->page('selectable');
        $this->assertSame(['2026-12-18'], array_map(fn ($n) => $n->getAttribute('data-date'), iterator_to_array($today->query('//button[@tabindex="0"]'))));

        $other = $this->parse('<x-ispa::calendar month="2027-03" today="2026-12-18" selectable />');
        $this->assertSame(['2027-03-01'], array_map(fn ($n) => $n->getAttribute('data-date'), iterator_to_array($other->query('//button[@tabindex="0"]'))));
    }

    public function test_root_carries_what_the_script_needs(): void
    {
        $root = $this->page('selectable')->query('//*[contains(@class, "i-calendar")]')->item(0);

        $this->assertSame('ispaCalendar()', $root->getAttribute('x-data'));
        $this->assertSame('2026-12', $root->getAttribute('data-month'));
        $this->assertSame('1', $root->getAttribute('data-week-start'));
        $this->assertStringContainsString('month=__MONTH__', $root->getAttribute('data-href'));
    }

    public function test_header_extra_slot_and_vietnamese_strings(): void
    {
        $dom = $this->parse('<x-ispa::calendar month="2026-12" today="2026-12-18"><x-slot:header-extra><a href="/new">New event</a></x-slot:header-extra></x-ispa::calendar>');
        $this->assertSame('New event', $this->text($dom, '//*[@data-part="header"]/a'));

        $this->app->setLocale('vi');
        $vi = $this->parse('<x-ispa::calendar month="2026-12" today="2026-12-18" :events="[[\'title\' => \'a\', \'start\' => \'2026-12-02\'], [\'title\' => \'b\', \'start\' => \'2026-12-02\'], [\'title\' => \'c\', \'start\' => \'2026-12-02\'], [\'title\' => \'d\', \'start\' => \'2026-12-02\']]" />');
        $this->assertSame(['Tháng trước', 'Tháng sau'], [$vi->query('//*[@data-part="nav"]/a')->item(0)->getAttribute('aria-label'), $vi->query('//*[@data-part="nav"]/a')->item(2)->getAttribute('aria-label')]);
        $this->assertSame('Hôm nay', $this->text($vi, '//*[@data-part="nav"]/a[2]'));
        $this->assertSame('+1 sự kiện', $this->text($vi, '//*[@data-part="more"]'));
        $this->assertSame('Sự kiện trong tháng', $this->text($vi, '//*[@data-part="agenda"]//h3'));
    }
}
