<?php

namespace IspaTech\Element\Blade\Tests;

/** The examples the component registry hands to a reader (tests/examples/<component>.blade.php) are rendered here, as written. */
class RegistryExamplesTest extends TestCase
{
    public function test_every_example_renders(): void
    {
        $shows = [
            'button' => 'Save', 'input' => 'value="Ada"', 'select' => 'Hanoi', 'table' => 'Grace', 'form' => '<form',
            'form-item' => 'As on the card', 'modal' => 'Rename the tag', 'pagination' => 'aria-current="page"', 'tag' => 'Published',
            'checkbox' => 'I agree to the terms', 'switch' => 'Two-step sign-in', 'textarea' => 'Call first', 'date-picker' => 'Due date', 'tabs' => 'Details body.',
            'breadcrumb' => 'Desk lamp', 'card' => 'Leave the parcel', 'drawer' => 'The page behind waits', 'popconfirm' => 'Delete this tag?', 'range-picker' => '2026-12-14',
            'radio-group' => 'value="published"', 'checkbox-group' => 'name="days[]"', 'chip-group' => 'Kind of place', 'input-number' => 'name="guests"', 'popover' => 'Only posts that are published.', 'empty' => 'Create an order',
        ];
        $files = array_map(fn (string $file) => basename($file, '.blade.php'), glob(__DIR__.'/examples/*.blade.php'));
        $this->assertEqualsCanonicalizing(array_keys($shows), $files);

        foreach ($shows as $name => $expected) {
            $html = $this->render(file_get_contents(__DIR__."/examples/{$name}.blade.php"));
            $this->assertStringContainsString($expected, $html, $name);
            $this->assertStringNotContainsString('<x-', $html, "{$name}: a tag was not compiled");
        }
    }
}
