<?php

namespace IspaTech\Element\Blade\Tests;

class SortableListTest extends TestCase
{
    private function list(string $attributes = 'name="order"'): string
    {
        return $this->render(<<<BLADE
<x-ispa::sortable-list {$attributes}>
    <x-ispa::sortable-list.item value="a" label="Mass times">Mass times</x-ispa::sortable-list.item>
    <x-ispa::sortable-list.item value="b" label="Lễ Giáng Sinh">Lễ Giáng Sinh</x-ispa::sortable-list.item>
    <x-ispa::sortable-list.item value="c">Contact</x-ispa::sortable-list.item>
</x-ispa::sortable-list>
BLADE);
    }

    public function test_renders_a_list_with_hidden_inputs_in_order(): void
    {
        $dom = $this->dom($this->list());

        $this->assertSame(3, $dom->query('//ul[@data-part="list"]/li')->length);
        $inputs = array_map(fn ($i) => $i->getAttribute('name').'='.$i->getAttribute('value'), iterator_to_array($dom->query('//li/input[@type="hidden"]')));
        $this->assertSame(['order[]=a', 'order[]=b', 'order[]=c'], $inputs);
        $this->assertSame('a', $dom->query('//li')->item(0)->getAttribute('data-key'));
    }

    public function test_the_handle_has_a_name_instructions_and_a_pressed_state(): void
    {
        $dom = $this->dom($this->list());
        $handles = iterator_to_array($dom->query('//button[@data-part="handle"]'));

        $this->assertSame(['Move Mass times', 'Move Lễ Giáng Sinh', 'Move c'], array_map(fn ($h) => $h->getAttribute('aria-label'), $handles));
        $this->assertSame('false', $handles[0]->getAttribute('aria-pressed'));
        $this->assertStringContainsString('touch-none', $handles[0]->getAttribute('class'));

        $help = $handles[0]->getAttribute('aria-describedby');
        $this->assertStringNotContainsString('__ISPA', $help);
        $this->assertSame($help, $handles[2]->getAttribute('aria-describedby'));
        $this->assertSame('Press Space to pick up. Use the arrow keys to move, Space to drop, Escape to cancel. Or press one handle, then another, to move the item there.', trim($dom->query("//*[@id='{$help}']")->item(0)->textContent));
        $this->assertSame('assertive', $dom->query('//*[@data-part="live"]')->item(0)->getAttribute('aria-live'));
    }

    public function test_hands_the_announcements_to_the_script(): void
    {
        $html = $this->list();

        $this->assertStringContainsString('ispaSortableList(', $html);
        $this->assertStringContainsString('{position} of {total}', html_entity_decode($html));
    }

    public function test_no_name_writes_no_input_and_disabled_reaches_the_handles(): void
    {
        $dom = $this->dom($this->list('disabled'));

        $this->assertSame(0, $dom->query('//input')->length);
        $this->assertSame(3, $dom->query('//button[@data-part="handle"][@disabled]')->length);
    }

    public function test_speaks_vietnamese_when_the_locale_is_vi(): void
    {
        app()->setLocale('vi');
        $dom = $this->dom($this->list());

        $this->assertSame('Di chuyển Mass times', $dom->query('//button[@data-part="handle"]')->item(0)->getAttribute('aria-label'));
    }
}
