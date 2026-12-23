<?php

namespace IspaTech\Element\Blade\Tests;

use IspaTech\Element\Blade\Support;

class SupportTest extends TestCase
{
    public function test_formats_numbers_like_intl_number_format(): void
    {
        // Expected strings are what `new Intl.NumberFormat(locale, options).format(n)` gives in the browser
        // (ICU puts a no-break space, U+00A0, before a unit).
        $this->assertSame('1,234.5', Support::formatNumber(1234.5, [], 'en-US'));
        $this->assertSame('1.234,5', Support::formatNumber(1234.5, [], 'vi'));
        $this->assertSame('26%', Support::formatNumber(0.256, ['style' => 'percent'], 'en-US'));
        $this->assertSame("1.500.000\u{A0}₫", Support::formatNumber(1500000, ['style' => 'currency', 'currency' => 'VND'], 'vi'));
        $this->assertSame('$1,234.50', Support::formatNumber(1234.5, ['style' => 'currency', 'currency' => 'USD'], 'en-US'));
        $this->assertSame("192,9\u{A0}Tr", Support::formatNumber(192900000, ['notation' => 'compact', 'maximumFractionDigits' => 1], 'vi'));
        $this->assertSame("192,9\u{A0}Tr\u{A0}₫", Support::formatNumber(192900000, ['style' => 'currency', 'currency' => 'VND', 'notation' => 'compact', 'maximumFractionDigits' => 1], 'vi'));
        $this->assertSame('$192.9M', Support::formatNumber(192900000, ['style' => 'currency', 'currency' => 'USD', 'notation' => 'compact', 'maximumFractionDigits' => 1], 'en-US'));
        $this->assertSame('2.40', Support::formatNumber(2.4, ['minimumFractionDigits' => 2], 'en-US'));
        $this->assertSame('1234', Support::formatNumber(1234, ['useGrouping' => false], 'en-US'));
    }

    public function test_splits_a_formatted_number_into_odometer_characters(): void
    {
        $this->assertSame(
            [['char' => '1', 'digit' => 1], ['char' => '.', 'digit' => null], ['char' => '5', 'digit' => 5], ['char' => ' ', 'digit' => null], ['char' => '₫', 'digit' => null]],
            Support::digits('1.5 ₫'),
        );
    }

    public function test_icon_paths_equal_the_core_package(): void
    {
        $source = file_get_contents(__DIR__.'/../../core/src/icons.ts');
        foreach (Support::STATUS_ICONS as $name => $path) {
            $this->assertStringContainsString("'{$path}'", $source, "status icon {$name} differs from packages/core/src/icons.ts");
        }
        $this->assertStringContainsString("'".Support::CLOSE_ICON."'", $source);
        $this->assertSame(5, preg_match_all('/^  (default|info|success|warning|danger):/m', $source));
    }

    public function test_unknown_icon_falls_back(): void
    {
        $this->assertSame(config('ispa-element.icons.reload-alert'), Support::icon('no-such-icon'));
        $this->assertSame(config('ispa-element.icons.inbox-outline'), Support::icon('inbox-outline'));
    }

    public function test_ids_are_unique(): void
    {
        $this->assertNotSame(Support::id('switch'), Support::id('switch'));
        // The same part for the whole response, so an id of another response cannot be equal.
        $this->assertMatchesRegularExpression('/^ispa-switch-[0-9a-f]{6}-\d+$/', $first = Support::id('switch'));
        $this->assertSame(explode('-', $first)[2], explode('-', Support::id('tabs'))[2]);
    }

    public function test_rounds_a_half_away_from_zero_like_the_browser(): void
    {
        $this->assertSame('3', Support::formatNumber(2.5, ['maximumFractionDigits' => 0], 'en-US'));
        $this->assertSame('-3', Support::formatNumber(-2.5, ['maximumFractionDigits' => 0], 'en-US'));
        $this->assertSame('4.3', Support::formatNumber(4.25, ['maximumFractionDigits' => 1], 'en-US'));
        $this->assertSame('$13', Support::formatNumber(12.5, ['style' => 'currency', 'currency' => 'USD', 'maximumFractionDigits' => 0], 'en-US'));
        $this->assertSame('$1.3M', Support::formatNumber(1250000, ['style' => 'currency', 'currency' => 'USD', 'notation' => 'compact', 'maximumFractionDigits' => 1], 'en-US'));
    }

    public function test_rows_reads_any_list(): void
    {
        $this->assertSame([['a' => 1], ['a' => 2]], Support::rows(collect([['a' => 1], (object) ['a' => 2], 'text'])));
        $this->assertSame([], Support::rows(null));
    }

    public function test_a_pair_with_broken_text_is_not_lost(): void
    {
        $this->assertCount(1, Support::readPairs(Support::pairMarker('Name', null, "caf\xE9")));
    }

    public function test_stat_reads_a_float_zero_and_rounds_the_change_before_its_sign(): void
    {
        $stat = fn (array $props) => Support::stat($props + ['value' => 5, 'delta' => null, 'previous' => null, 'reverse' => false, 'format' => 'number', 'fractionDigits' => 0, 'currency' => 'VND', 'compact' => true, 'meter' => null]);
        $this->assertTrue($stat(['value' => 0.0])['zero']);
        $this->assertTrue($stat(['value' => '0.00'])['zero']);
        $flat = $stat(['delta' => -0.04]);
        $this->assertSame(['0%', '', 'neutral'], [$flat['deltaText'], $flat['deltaIcon'], $flat['deltaClass']]);
        $this->assertSame('-2.5%', $stat(['delta' => -2.5])['deltaText']);
    }
}
