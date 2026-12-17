<?php

namespace IspaTech\Element\Blade;

/**
 * What the `color-input` view needs: the same hex reading and WCAG 2.x contrast ratio as `packages/core/src/color.ts`.
 * A test feeds both the cases in `packages/contracts/fixtures/color-input.json`, and they must agree.
 */
final class Color
{
    /** `#abc`, `abc`, `#AABBCC` and ` #AbCdEf ` give `#aabbcc` style text (lower case, six digits); anything else gives null. */
    public static function parseHex(?string $input): ?string
    {
        if (! preg_match('/^#?([0-9a-f]{3}|[0-9a-f]{6})$/iD', trim((string) $input), $m)) {
            return null;
        }
        $digits = strlen($m[1]) === 3 ? preg_replace('/(.)/', '$1$1', $m[1]) : $m[1];

        return '#'.strtolower((string) $digits);
    }

    /** The contrast ratio of two colours (1 to 21), rounded down to 2 decimals, so a ratio just under a WCAG threshold never reads as passing. A colour that is not a hex colour gives 0. */
    public static function contrastRatio(?string $a, ?string $b): float
    {
        $x = self::parseHex($a);
        $y = self::parseHex($b);
        if ($x === null || $y === null) {
            return 0.0;
        }
        [$la, $lb] = [self::luminance($x), self::luminance($y)];
        $ratio = (max($la, $lb) + 0.05) / (min($la, $lb) + 0.05);

        return floor($ratio * 100) / 100;
    }

    /** WCAG AA: 4.5 for normal text, 3 for large text. */
    public static function passesAA(float $ratio, bool $large = false): bool
    {
        return $ratio >= ($large ? 3 : 4.5);
    }

    /** A ratio as text, with up to 2 decimals and no trailing zeros (`8.89`, `4.5`, `21`), the same as JavaScript's `String(number)`. */
    public static function formatRatio(float $ratio): string
    {
        return rtrim(rtrim(number_format($ratio, 2, '.', ''), '0'), '.');
    }

    private static function luminance(string $hex): float
    {
        $channel = function (int $at) use ($hex): float {
            $c = hexdec(substr($hex, $at, 2)) / 255;

            return $c <= 0.03928 ? $c / 12.92 : (($c + 0.055) / 1.055) ** 2.4;
        };

        return 0.2126 * $channel(1) + 0.7152 * $channel(3) + 0.0722 * $channel(5);
    }
}
