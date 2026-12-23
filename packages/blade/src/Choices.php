<?php

namespace IspaTech\Element\Blade;

use Closure;
use Illuminate\Contracts\View\Factory;
use Illuminate\Support\HtmlString;

/**
 * What the choice controls share: a checkbox, a checkbox group or a chip group posts nothing when nothing is chosen, so after a
 * failed request a missing key alone cannot tell "emptied" from "another form was sent". Each of them therefore renders a hidden
 * `_ispa_fields[]` input with its name, and only a name in that list counts as emptied. A `<x-ispa::form>` with method GET takes
 * these inputs out again, so they never reach an address.
 */
final class Choices
{
    public const MARKER = '_ispa_fields';

    /**
     * The values the last request posted for `$name`: `[]` when the control was in that request with nothing chosen, null when the
     * last request says nothing about it and the given value stays.
     *
     * @return list<string>|null
     */
    public static function posted(?string $name): ?array
    {
        $key = Support::dotName($name);
        if ($key === null || ! request()->hasSession()) {
            return null;
        }
        $missing = new \stdClass;
        $old = old($key, $missing);
        if ($old === $missing) {
            return in_array($key, (array) old(self::MARKER, []), true) ? [] : null;
        }

        return array_values(array_map(
            fn ($value) => is_bool($value) ? ($value ? 'true' : 'false') : (string) $value,
            array_filter(is_array($old) ? $old : [$old], fn ($value) => is_scalar($value)),
        ));
    }

    /** The hidden input that says the control was in the request; nothing without a name or when the control is disabled. */
    public static function marker(?string $name, bool $disabled = false): HtmlString
    {
        $key = Support::dotName($name);

        return new HtmlString($key === null || $disabled ? '' : '<input type="hidden" name="'.self::MARKER.'[]" value="'.e($key).'" data-part="field-marker" />');
    }

    /** The HTML of a form's slot without the markers, for a form that writes its fields into the address. */
    public static function withoutMarkers(string $html): string
    {
        return (string) preg_replace('/<input\b[^>]*\bdata-part="field-marker"[^>]*>/', '', $html);
    }

    /**
     * Whether the component being rendered sits in the slot of a `checkbox-group`. `@aware` cannot tell: it sees only the
     * attributes a page wrote, and a slot renders before the view of the group that holds it.
     */
    public static function inCheckboxGroup(Factory $env): bool
    {
        if (! property_exists($env, 'componentStack')) {
            return false;
        }
        $stack = Closure::bind(fn (): array => $this->componentStack, $env, $env::class)();
        foreach ($stack as $view) {
            if (is_string($view) && str_ends_with($view, '::checkbox-group')) {
                return true;
            }
        }

        return false;
    }
}
