<?php

namespace IspaTech\Element\Blade;

use Closure;
use Illuminate\Contracts\View\Factory;
use Illuminate\Support\HtmlString;

/**
 * What the choice controls share: a checkbox, a checkbox group or a chip group posts nothing when nothing is chosen, so after a
 * failed request a missing key alone cannot tell "emptied" from "another form was sent". Each of them therefore leaves an HTML comment
 * with its name, and a `<x-ispa::form>` that posts turns those into hidden `_ispa_fields[]` inputs: then only a name in that list
 * counts as emptied. A form the page writes itself, and every GET form, sends nothing extra.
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
        $old = Support::old($key, $missing);
        if ($old === $missing) {
            // Without the list the last form was not a `<x-ispa::form>`: any old input then counts for this control.
            $posted = Support::old(self::MARKER);

            return ($posted === null ? Support::old() !== [] : in_array($key, (array) $posted, true)) ? [] : null;
        }

        return array_values(array_map(
            fn ($value) => is_bool($value) ? ($value ? 'true' : 'false') : (string) $value,
            array_filter(is_array($old) ? $old : [$old], fn ($value) => is_scalar($value)),
        ));
    }

    /** The comment that names the control for the form around it; nothing without a name or when the control is disabled. */
    public static function marker(?string $name, bool $disabled = false): HtmlString
    {
        $key = Support::dotName($name);

        return new HtmlString($key === null || $disabled ? '' : '<!--ispa-field:'.base64_encode($key).'-->');
    }

    /** The HTML of a form's slot with the comments turned into hidden inputs, or taken out for a form that writes its fields into the address. */
    public static function resolveMarkers(string $html, bool $posts): string
    {
        return (string) preg_replace_callback(
            '/<!--ispa-field:([A-Za-z0-9+\/=]*)-->/',
            fn (array $m): string => $posts ? '<input type="hidden" name="'.self::MARKER.'[]" value="'.e((string) base64_decode($m[1])).'" data-part="field-marker" />' : '',
            $html,
        );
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
