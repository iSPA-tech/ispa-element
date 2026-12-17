<?php

namespace IspaTech\Element\Blade;

/**
 * The options of a `select`, whichever way the page gave them: an `options` array, or `select-option` and
 * `select-opt-group` children. The children write themselves as marker comments (the technique `descriptions-item`
 * uses) and the select reads the markers back out of its slot, so the order on the page is the order in the list.
 *
 * An entry is `['value' => string, 'label' => string, 'disabled' => bool, 'group' => string, 'html' => ?string]`:
 * `label` is plain text (for the filter and the chosen value), `html` the content of an option that has any.
 * An entry from an `options` array may also carry `description` (a second line) and `avatar` (an image URL, or ''
 * for initials); `select-option` children never do.
 */
final class Options
{
    /** One `select-option` as a marker comment. */
    public static function optionMarker(string $value, string $label, bool $disabled, ?string $html): string
    {
        return '<!--ispa-option:'.self::encode(['value' => $value, 'label' => $label, 'disabled' => $disabled, 'html' => $html]).'-->';
    }

    /** One `select-opt-group` as a marker comment; its options are read out of the group's own slot. */
    public static function groupMarker(string $label, string $slot): string
    {
        return '<!--ispa-optgroup:'.self::encode(['label' => $label, 'options' => self::read($slot)]).'-->';
    }

    /**
     * The entries of a rendered select slot, in order; options inside a group carry the group's label.
     *
     * @return list<array{value: string, label: string, disabled: bool, group: string, html: ?string}>
     */
    public static function read(string $html, string $group = ''): array
    {
        preg_match_all('/<!--ispa-(option|optgroup):([A-Za-z0-9+\/=]+)-->/', $html, $matches, PREG_SET_ORDER);
        $out = [];
        foreach ($matches as [, $kind, $encoded]) {
            $data = json_decode((string) base64_decode($encoded), true) ?: [];
            if ($kind === 'optgroup') {
                foreach ($data['options'] ?? [] as $entry) {
                    $out[] = ['group' => (string) ($data['label'] ?? '')] + $entry;
                }

                continue;
            }
            $out[] = [
                'value' => (string) ($data['value'] ?? ''),
                'label' => (string) ($data['label'] ?? ''),
                'disabled' => (bool) ($data['disabled'] ?? false),
                'group' => $group,
                'html' => $data['html'] ?? null,
            ];
        }

        return $out;
    }

    /**
     * The entries of an `options` prop: scalars, `['label', 'value', 'disabled']`, or groups `['label', 'options' => [...]]`.
     *
     * @param  iterable<mixed>  $options
     * @return list<array{value: string, label: string, disabled: bool, group: string, html: ?string, description?: string, avatar?: ?string}>
     */
    public static function fromArray(iterable $options, string $group = ''): array
    {
        $out = [];
        foreach ($options as $item) {
            if (! is_array($item) && ! is_object($item)) {
                $out[] = ['value' => (string) $item, 'label' => (string) $item, 'disabled' => false, 'group' => $group, 'html' => null];

                continue;
            }
            $nested = data_get($item, 'options');
            if (is_iterable($nested)) {
                array_push($out, ...self::fromArray($nested, (string) data_get($item, 'label', '')));

                continue;
            }
            $value = data_get($item, 'value');
            $description = data_get($item, 'description');
            $avatar = data_get($item, 'avatar');
            $out[] = [
                'value' => (string) $value,
                'label' => (string) data_get($item, 'label', $value),
                'disabled' => (bool) data_get($item, 'disabled', false),
                'group' => $group,
                'html' => null,
                'description' => is_string($description) ? $description : '',
                'avatar' => is_string($avatar) ? $avatar : null,
            ];
        }

        return $out;
    }

    private static function encode(array $data): string
    {
        return base64_encode((string) json_encode($data));
    }
}
