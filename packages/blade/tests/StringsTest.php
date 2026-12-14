<?php

namespace IspaTech\Element\Blade\Tests;

class StringsTest extends TestCase
{
    public function test_every_string_has_vi_wording(): void
    {
        $en = $this->flatten(require __DIR__.'/../resources/lang/en/element.php');
        $vi = $this->flatten(require __DIR__.'/../resources/lang/vi/element.php');

        $this->assertNotEmpty($en);
        $this->assertSame([], array_values(array_diff(array_keys($en), array_keys($vi))), 'a key is missing from vi/element.php');
        $this->assertSame([], array_values(array_diff(array_keys($vi), array_keys($en))), 'a key of vi/element.php is not in en/element.php');
        foreach ($vi as $key => $text) {
            $this->assertNotSame('', trim($text), "{$key}: empty vi wording");
        }
    }

    public function test_every_string_a_view_uses_exists(): void
    {
        $en = $this->flatten(require __DIR__.'/../resources/lang/en/element.php');
        foreach (glob(__DIR__.'/../resources/views/components/*.blade.php') as $view) {
            preg_match_all("/ispa-element::element\.([a-z0-9_.]+)/", (string) file_get_contents($view), $matches);
            foreach ($matches[1] as $key) {
                $this->assertArrayHasKey($key, $en, basename($view).": string {$key} has no wording");
            }
        }
    }

    /** @return array<string, string> */
    private function flatten(array $lines, string $prefix = ''): array
    {
        $flat = [];
        foreach ($lines as $key => $value) {
            is_array($value) ? $flat += $this->flatten($value, $prefix.$key.'.') : $flat[$prefix.$key] = $value;
        }

        return $flat;
    }
}
