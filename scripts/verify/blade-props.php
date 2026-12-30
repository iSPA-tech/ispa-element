<?php
// Reads the `@props` of Blade views with the lexer of PHP and evaluates them, and compares the values with the texts of the registry.
// Input: { "<entry>": { "file": "…", "props": { "<name>": "<text of the default>" | null } } }. Output: for each entry the names that PHP
// sees, and for each name true, false, or null where a text does not evaluate. It needs PHP alone: no Composer, no Laravel.

/** A helper of Laravel that a default calls answers with its name and arguments, the same on both sides. */
function evaluated(string $code): mixed
{
    for (;;) {
        try {
            return eval("return $code;");
        } catch (Error $error) {
            if (! preg_match('/undefined function (\w+)\(\)/', $error->getMessage(), $found)) {
                throw $error;
            }
            eval("function {$found[1]}(...\$given) { return ['{$found[1]}', \$given]; }");
        }
    }
}

/** The argument of `@props( … )`, or null where the view has none. */
function declared(string $view): ?string
{
    $view = preg_replace('/\{\{--.*?--\}\}/s', '', $view);
    $start = strpos($view, '@props(');
    if ($start === false) {
        return null;
    }
    [$depth, $out] = [0, ''];
    foreach (array_slice(token_get_all('<?php '.substr($view, $start + 6)), 1) as $token) {
        $text = is_array($token) ? $token[1] : $token;
        $out .= $text;
        $depth += $token === '(' ? 1 : ($token === ')' ? -1 : 0);
        if ($depth === 0) {
            return $out;
        }
    }
    throw new RuntimeException('the brackets of @props do not close');
}

$answer = [];
foreach (json_decode(stream_get_contents(STDIN), true) as $where => ['file' => $file, 'props' => $props]) {
    $code = declared(file_get_contents($file));
    $real = [];
    foreach ($code === null ? [] : evaluated($code) as $key => $value) {
        $real[is_int($key) ? $value : $key] = is_int($key) ? null : [$value];
    }
    $equal = [];
    foreach ($props as $name => $text) {
        if (! array_key_exists($name, $real)) {
            $equal[$name] = false;
            continue;
        }
        try {
            $said = $text === null ? null : [evaluated($text)];
            $equal[$name] = var_export($said, true) === var_export($real[$name], true);
        } catch (Throwable) {
            $equal[$name] = null;
        }
    }
    $answer[$where] = ['names' => array_map('strval', array_keys($real)), 'equal' => (object) $equal];
}
echo json_encode($answer);
