<?php

namespace IspaTech\Element\Blade;

use Illuminate\Support\HtmlString;
use Illuminate\Support\Js as LaravelJs;

/**
 * A PHP value as a JavaScript literal for an Alpine expression. `Js::from()` of Laravel writes an array as `JSON.parse('…')`, and the build of
 * Alpine for a strict Content Security Policy knows no global variable, `JSON` neither. The literal has no `"`, `<`, `>` or `&`, so it stands
 * in an attribute as it is, escaped again or not.
 */
final class Js
{
    public static function from(mixed $data): HtmlString
    {
        // Every quote inside a string is \u0022 or \u0027 here: the double quotes that are left are the ones around the strings.
        return new HtmlString(str_replace('"', "'", LaravelJs::encode($data)));
    }
}
