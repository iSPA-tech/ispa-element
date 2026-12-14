<?php

namespace IspaTech\Element\Blade;

/**
 * The entries of a `menu`, whichever way the page wrote them: `menu-item` and `menu-divider` children write themselves
 * as marker comments (the technique `descriptions-item` and `select-option` use) and the menu reads the markers back out
 * of its slot, so the order on the page is the order in the list and the menu alone knows its look, the selected keys
 * and the position-based default keys.
 *
 * An entry is `['type' => 'divider']` or `['type' => 'item', 'key' => string, 'danger' => bool, 'disabled' => bool,
 * 'href' => string, 'icon' => ?string, 'html' => string]`.
 */
final class Menus
{
    /** One `menu-item` as a marker comment. */
    public static function itemMarker(string $key, bool $danger, bool $disabled, string $href, ?string $icon, string $html): string
    {
        return '<!--ispa-menu:'.base64_encode((string) json_encode(['type' => 'item', 'key' => $key, 'danger' => $danger, 'disabled' => $disabled, 'href' => $href, 'icon' => $icon, 'html' => $html])).'-->';
    }

    /** One `menu-divider` as a marker comment. */
    public static function dividerMarker(): string
    {
        return '<!--ispa-menu:'.base64_encode((string) json_encode(['type' => 'divider'])).'-->';
    }

    /**
     * The entries of a rendered menu slot, in order. An item without a `key` gets `item_<position>` (the position among all entries).
     *
     * @return list<array<string, mixed>>
     */
    public static function read(string $html): array
    {
        preg_match_all('/<!--ispa-menu:([A-Za-z0-9+\/=]+)-->/', $html, $matches);
        $out = [];
        foreach ($matches[1] as $encoded) {
            $entry = json_decode((string) base64_decode($encoded), true) ?: [];
            if (($entry['type'] ?? '') === 'item' && ($entry['key'] ?? '') === '') {
                $entry['key'] = 'item_'.count($out);
            }
            $out[] = $entry;
        }

        return $out;
    }

    /** `trigger` as a list of names: one name, a list of names, or nothing. */
    public static function names(mixed $value): array
    {
        return is_array($value) ? array_values(array_map('strval', $value)) : (is_string($value) && $value !== '' ? [$value] : []);
    }

    /** A prop that is on: not false, null, `'false'`, `0` or `'0'`. */
    public static function on(mixed $value): bool
    {
        return ! in_array($value, [false, null, 'false', 0, '0'], true);
    }

    /** A map of CSS properties (`['maxWidth' => '20rem']`) as an inline style that wins over the utilities, as `overlayStyle` does in Vue. */
    public static function important(mixed $styles): string
    {
        $out = [];
        foreach (is_array($styles) ? $styles : [] as $name => $value) {
            $property = strtolower((string) preg_replace('/(?<!^)[A-Z]/', '-$0', (string) $name));
            if (preg_match('/^-?[a-z][a-z0-9-]*$/', $property) && is_scalar($value) && ! preg_match('/[;{}]/', (string) $value)) {
                $out[] = $property.': '.$value.' !important';
            }
        }

        return implode('; ', $out);
    }
}
