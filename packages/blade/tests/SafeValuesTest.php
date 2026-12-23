<?php

namespace IspaTech\Element\Blade\Tests;

use IspaTech\Element\Blade\Support;

/** `Support::safeHref` and `Support::cssColor` answer the shared cases the way the core module does. */
class SafeValuesTest extends TestCase
{
    public function test_the_shared_cases(): void
    {
        $cases = json_decode((string) file_get_contents(__DIR__.'/../../contracts/fixtures/safe-values.json'), true);
        foreach (['href' => Support::safeHref(...), 'color' => Support::cssColor(...)] as $kind => $read) {
            foreach ($cases[$kind]['kept'] as $value) {
                $this->assertSame(trim($value), $read($value), json_encode($value));
            }
            foreach ($cases[$kind]['dropped'] as $value) {
                $this->assertNull($read($value), json_encode($value));
            }
            $this->assertNull($read(null));
        }
    }
}
