<?php

namespace IspaTech\Element\Blade;

use BackedEnum;
use Illuminate\Contracts\Support\Arrayable;
use Illuminate\Contracts\Support\Htmlable;
use Illuminate\Contracts\Support\Jsonable;
use Illuminate\Support\HtmlString;
use Illuminate\Support\Js as LaravelJs;
use JsonSerializable;
use UnitEnum;

/**
 * A PHP value as a JavaScript literal for an Alpine expression. `Js::from()` of Laravel writes an array as `JSON.parse('…')`, and the build of
 * Alpine for a strict Content Security Policy knows no global variable, `JSON` neither. The literal has no `"`, `<`, `>` or `&`, so it stands
 * in an attribute as it is, escaped again or not.
 */
final class Js
{
    public static function from(mixed $data): HtmlString
    {
        if ($data instanceof UnitEnum) {
            $data = $data instanceof BackedEnum ? $data->value : $data->name;
        } elseif ($data instanceof Jsonable) {
            // Read and written again: a `toJson()` that ignores its flags would leave a quote in a text as it is.
            $data = json_decode($data->toJson(), flags: JSON_THROW_ON_ERROR);
        } elseif ($data instanceof Htmlable && ! $data instanceof Arrayable && ! $data instanceof JsonSerializable) {
            $data = $data->toHtml();
        }

        // Every quote inside a string is \u0022 or \u0027 here: the double quotes that are left are the ones around the strings.
        return new HtmlString(str_replace('"', "'", LaravelJs::encode($data)));
    }
}
