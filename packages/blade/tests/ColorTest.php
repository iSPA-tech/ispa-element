<?php

namespace IspaTech\Element\Blade\Tests;

use IspaTech\Element\Blade\Color;
use PHPUnit\Framework\Attributes\DataProvider;

class ColorTest extends TestCase
{
    /** The same cases as `packages/core/test/color.test.ts`. */
    private static function fixture(): array
    {
        return json_decode((string) file_get_contents(__DIR__.'/../../contracts/fixtures/color-input.json'), true, 512, JSON_THROW_ON_ERROR);
    }

    public static function parseCases(): array
    {
        return array_map(fn ($c) => [$c], self::fixture()['parse']);
    }

    public static function contrastCases(): array
    {
        return array_map(fn ($c) => [$c], self::fixture()['contrast']);
    }

    #[DataProvider('parseCases')]
    public function test_parse_hex_gives_the_fixture_value(array $case): void
    {
        $this->assertSame($case['hex'], Color::parseHex($case['input']));
    }

    #[DataProvider('contrastCases')]
    public function test_contrast_gives_the_fixture_ratio(array $case): void
    {
        $ratio = Color::contrastRatio($case['a'], $case['b']);

        $this->assertEqualsWithDelta($case['ratio'], $ratio, 0.0001);
        $this->assertSame($case['aa'], Color::passesAA($ratio));
        $this->assertSame($case['aaLarge'], Color::passesAA($ratio, true));
    }

    public function test_format_ratio_drops_trailing_zeros(): void
    {
        $this->assertSame('8.89', Color::formatRatio(8.89));
        $this->assertSame('4.5', Color::formatRatio(4.5));
        $this->assertSame('21', Color::formatRatio(21.0));
        $this->assertSame('1', Color::formatRatio(1.0));
    }
}
