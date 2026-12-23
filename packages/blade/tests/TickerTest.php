<?php

namespace IspaTech\Element\Blade\Tests;

class TickerTest extends TestCase
{
    public function test_ticker_is_a_named_region_with_the_first_copy_of_the_items_only(): void
    {
        $html = $this->render('<x-ispa::ticker title="Tin mới" :items="$items" />', ['items' => [
            ['label' => 'Admissions open', 'href' => '/admissions', 'meta' => '12/12'],
            ['label' => 'Holiday schedule', 'meta' => '10/12'],
            ['label' => 'New course list', 'href' => '/courses'],
        ]]);
        $dom = $this->dom($html);
        $root = $this->root($html);

        $this->assertSame('region', $root->getAttribute('role'));
        $this->assertSame('Tin mới', $root->getAttribute('aria-label'));
        $this->assertStringContainsString('ispaTicker(', $root->getAttribute('x-data'));
        $this->assertSame('false', $root->getAttribute('data-loop'));
        $this->assertSame('Tin mới', trim($dom->query('//*[@data-part="title"]')->item(0)->textContent));
        $this->assertSame(1, $dom->query('//*[@data-part="copy"]')->length);
        $this->assertSame(3, $dom->query('//*[@data-part="copy"]/li')->length);
        $this->assertSame(['/admissions', '/courses'], array_map(fn ($a) => $a->getAttribute('href'), iterator_to_array($dom->query('//*[@data-part="copy"]//a'))));
        $this->assertSame(['12/12', '10/12'], array_map(fn ($m) => trim($m->textContent), iterator_to_array($dom->query('//*[@data-part="meta"]'))));
        // No duration: the script paces the loop at 60 pixels a second from the measured line.
        $this->assertStringNotContainsString('--marquee-duration', $html);
        $this->assertStringContainsString('speed: 60, duration: 0', $root->getAttribute('x-data'));
    }

    public function test_ticker_writes_a_set_duration_and_passes_the_speed_to_the_script(): void
    {
        $html = $this->render('<x-ispa::ticker :items="$items" :duration="12" :speed="40" />', ['items' => [['label' => 'A']]]);

        $this->assertStringContainsString('--marquee-duration: 12s', $html);
        $this->assertStringContainsString('speed: 40, duration: 12', $this->root($html)->getAttribute('x-data'));
    }

    public function test_ticker_pause_button_is_hidden_until_the_script_runs_and_names_come_from_the_language(): void
    {
        $html = $this->render('<x-ispa::ticker :items="[[\'label\' => \'A\']]" />');
        $button = $this->dom($html)->query('//*[@data-part="pause-button"]')->item(0);
        $this->assertTrue($button->hasAttribute('hidden'));
        $this->assertSame('Pause', $button->getAttribute('aria-label'));
        $this->assertSame('Pause', $this->root($html)->getAttribute('data-pause'));
        $this->assertSame('Play', $this->root($html)->getAttribute('data-play'));
        $this->assertSame('Latest news', $this->root($html)->getAttribute('aria-label'));

        $this->app->setLocale('vi');
        $vi = $this->render('<x-ispa::ticker :items="[[\'label\' => \'A\']]" />');
        $this->assertSame('Tạm dừng', $this->root($vi)->getAttribute('data-pause'));
        $this->assertSame('Phát', $this->root($vi)->getAttribute('data-play'));
        $this->assertSame('Tin mới nhất', $this->root($vi)->getAttribute('aria-label'));
    }

    public function test_ticker_pause_rules_are_utilities_on_the_track(): void
    {
        $track = fn (string $attributes) => $this->dom($this->render("<x-ispa::ticker :items=\"[['label' => 'A']]\" {$attributes} />"))->query('//*[@data-part="track"]')->item(0)->getAttribute('class');
        $on = $track('');
        $this->assertStringContainsString('motion-safe:[:where(.group[data-loop=true])_&]:animate-marquee', $on);
        $this->assertStringContainsString('has-[:focus]:[animation-play-state:paused]!', $on);
        $this->assertStringContainsString('group-data-[hidden=true]:[animation-play-state:paused]!', $on);
        $this->assertStringContainsString('hover:[animation-play-state:paused]!', $on);
        $this->assertStringNotContainsString('hover:[animation-play-state:paused]!', $track(':pause-on-hover="false"'));
    }

    public function test_ticker_with_autoplay_off_is_a_strip_the_keyboard_can_reach(): void
    {
        $viewport = fn (string $attributes) => $this->dom($this->render("<x-ispa::ticker :items=\"[['label' => 'A']]\" {$attributes} />"))->query('//*[@data-part="viewport"]')->item(0);
        // Without the script nothing loops, so the strip is reachable; the script removes the tab stop when the loop starts.
        $this->assertSame('0', $viewport('')->getAttribute('tabindex'));
        $this->assertSame('0', $viewport(':autoplay="false"')->getAttribute('tabindex'));
        $this->assertStringContainsString('motion-safe:group-data-[loop=true]:overflow-hidden', $viewport('')->getAttribute('class'));
        $this->assertStringNotContainsString('overflow-hidden', $viewport(':autoplay="false"')->getAttribute('class'));
    }

    public function test_ticker_takes_its_items_from_the_slot_when_there_is_no_items_prop(): void
    {
        $html = $this->render('<x-ispa::ticker><a href="/a">First</a><span>Second</span></x-ispa::ticker>');
        $dom = $this->dom($html);
        $this->assertSame(1, $dom->query('//*[@data-part="copy"]')->length);
        $this->assertSame(['First', 'Second'], array_map(fn ($n) => trim($n->textContent), iterator_to_array($dom->query('//*[@data-part="copy"]/*'))));
    }

    public function test_ticker_ignores_items_without_a_label_and_escapes_the_text(): void
    {
        $attack = '<img src=x onerror=alert(1)>';
        $html = $this->render('<x-ispa::ticker :items="$items" />', ['items' => [['label' => $attack, 'meta' => $attack, 'href' => '/a'], ['href' => '/skip'], 'text', 5]]);
        $dom = $this->dom($html);
        $this->assertSame(0, $dom->query('//img | //*[@onerror]')->length);
        $this->assertSame(1, $dom->query('//*[@data-part="copy"]/li')->length);
        $this->assertSame($attack, trim($dom->query('//*[@data-part="copy"]/li/a')->item(0)->textContent));
    }

    public function test_ticker_writes_no_link_for_an_address_that_runs_code(): void
    {
        $html = $this->render('<x-ispa::ticker :items="$items" />', ['items' => [['label' => 'Bad', 'href' => ' javascript:alert(1)']]]);

        $this->assertStringNotContainsString('<a ', $html);
        $this->assertStringContainsString('Bad', $html);
    }
}
