<?php

namespace IspaTech\Element\Blade\Tests;

use DOMElement;

/** The floating layers: dropdown, menu, tooltip, popover, popconfirm. Closed markup, ids, strings, menu items. */
class FloatingTest extends TestCase
{
    private const MENU = '<x-ispa::menu><x-ispa::menu-item key="edit">Edit</x-ispa::menu-item><x-ispa::menu-item key="copy" disabled>Copy</x-ispa::menu-item><x-ispa::menu-divider /><x-ispa::menu-item key="remove" danger>Delete</x-ispa::menu-item></x-ispa::menu>';

    private function dropdown(string $attributes = ''): string
    {
        return $this->render('<x-ispa::dropdown '.$attributes.'><x-ispa::button>Actions</x-ispa::button><x-slot:overlay>'.self::MENU.'</x-slot:overlay></x-ispa::dropdown>');
    }

    private function panel(string $html, string $part = 'panel'): DOMElement
    {
        $panel = $this->dom($html)->query('//*[@data-part="'.$part.'"]')->item(0);
        $this->assertInstanceOf(DOMElement::class, $panel);

        return $panel;
    }

    // Dropdown -------------------------------------------------------------------------------------------

    public function test_dropdown_renders_closed_without_javascript(): void
    {
        $html = $this->dropdown();
        $dom = $this->dom($html);
        $root = $this->root($html);

        $this->assertStringNotContainsString('x-cloak', $html);
        $this->assertFalse($root->hasAttribute('hidden'));
        $this->assertStringContainsString('ispaDropdown(', $root->getAttribute('x-data'));
        // The trigger is in the page; the panel is in the DOM, hidden, and holds the menu.
        $this->assertSame('Actions', trim($dom->query('//*[@data-part="trigger"]//button')->item(0)->textContent));
        $panel = $this->panel($html);
        $this->assertTrue($panel->hasAttribute('hidden'));
        $this->assertNotSame('', $panel->getAttribute('id'));
        $this->assertSame(1, $dom->query('//*[@data-part="panel"]//*[@role="menu"]')->length);
        $this->assertSame(3, $dom->query('//*[@data-part="panel"]//*[@role="menuitem"]')->length);
    }

    public function test_dropdown_passes_its_props_to_the_component(): void
    {
        $config = $this->root($this->dropdown('trigger="click" placement="bottomRight" disabled'))->getAttribute('x-data');
        $this->assertStringContainsString('"click"', $config);
        $this->assertStringContainsString('bottomRight', $config);
        $this->assertStringContainsString('"disabled":true', $config);

        // The default opens on hover, below the trigger, at its left edge.
        $default = $this->root($this->dropdown())->getAttribute('x-data');
        $this->assertStringContainsString('"hover"', $default);
        $this->assertStringContainsString('bottomLeft', $default);
        $this->assertStringContainsString('"open":false', $default);
    }

    public function test_dropdown_instances_have_distinct_panel_ids_and_attributes_land_on_the_root(): void
    {
        $dom = $this->dom($this->dropdown('class="mt-8 extra" id="mine" data-test="yes"').$this->dropdown());
        $ids = array_map(fn (DOMElement $el) => $el->getAttribute('id'), iterator_to_array($dom->query('//*[@data-part="panel"]')));
        $this->assertCount(2, $ids);
        $this->assertNotSame($ids[0], $ids[1]);

        $root = $dom->query('//*[@id="mine"]')->item(0);
        $this->assertInstanceOf(DOMElement::class, $root);
        $this->assertSame('yes', $root->getAttribute('data-test'));
        $this->assertContains('mt-8', explode(' ', $root->getAttribute('class')));
    }

    public function test_dropdown_open_renders_the_panel_shown(): void
    {
        $html = $this->dropdown(':model-value="true"');
        $this->assertFalse($this->panel($html)->hasAttribute('hidden'));
        $this->assertStringContainsString('"open":true', $this->root($html)->getAttribute('x-data'));
    }

    // Menu ------------------------------------------------------------------------------------------------

    public function test_menu_renders_items_dividers_and_states(): void
    {
        $html = $this->render(self::MENU);
        $dom = $this->dom($html);
        $menu = $this->root($html);

        $this->assertSame('menu', $menu->getAttribute('role'));
        $this->assertSame('vertical', $menu->getAttribute('aria-orientation'));
        $items = $dom->query('//*[@role="menuitem"]');
        $this->assertSame(['Edit', 'Copy', 'Delete'], array_map(fn (DOMElement $el) => trim($el->textContent), iterator_to_array($items)));
        $this->assertSame(['edit', 'copy', 'remove'], array_map(fn (DOMElement $el) => $el->getAttribute('data-key'), iterator_to_array($items)));
        $this->assertSame(1, $dom->query('//*[@role="separator"]')->length);
        $this->assertSame('true', $items->item(1)->getAttribute('aria-disabled'));
        $this->assertStringContainsString('cursor-not-allowed', $items->item(1)->getAttribute('class'));
        $this->assertStringContainsString('text-danger-ink', $items->item(2)->getAttribute('class'));
        // One tab stop on the menu itself until an item has the focus; the items are reached by the roving focus.
        $this->assertSame('-1', $items->item(0)->getAttribute('tabindex'));
        $this->assertSame('0', $menu->getAttribute('tabindex'));
    }

    public function test_menu_item_with_href_is_a_link_and_a_disabled_one_is_not(): void
    {
        $html = $this->render('<x-ispa::menu><x-ispa::menu-item key="docs" href="/docs">Docs</x-ispa::menu-item><x-ispa::menu-item key="off" href="/off" disabled>Off</x-ispa::menu-item></x-ispa::menu>');
        $dom = $this->dom($html);
        $link = $dom->query('//a[@role="menuitem"]')->item(0);
        $this->assertInstanceOf(DOMElement::class, $link);
        $this->assertSame('/docs', $link->getAttribute('href'));
        $this->assertSame('none', $link->parentNode->getAttribute('role'));
        $this->assertSame(0, $dom->query('//*[@href="/off"]')->length);
        $this->assertSame(2, $dom->query('//*[@role="menuitem"]')->length);
    }

    public function test_menu_marks_the_selected_item_and_the_inline_mode(): void
    {
        $html = $this->render('<x-ispa::menu :selected-keys="[\'b\']" mode="inline"><x-ispa::menu-item key="a">A</x-ispa::menu-item><x-ispa::menu-item key="b">B</x-ispa::menu-item></x-ispa::menu>');
        $dom = $this->dom($html);
        $this->assertSame('true', $dom->query('//*[@data-key="b"]')->item(0)->getAttribute('aria-current'));
        $this->assertFalse($dom->query('//*[@data-key="a"]')->item(0)->hasAttribute('aria-current'));
        $this->assertSame('inline', $this->root($html)->getAttribute('data-mode'));
    }

    public function test_menu_item_icon_slot_and_menu_attributes(): void
    {
        $html = $this->render('<x-ispa::menu class="w-56 extra" data-test="yes"><x-ispa::menu-item key="a"><x-slot:icon><i data-icon>*</i></x-slot:icon>
 Overview</x-ispa::menu-item></x-ispa::menu>');
        $dom = $this->dom($html);
        $this->assertSame(1, $dom->query('//*[@data-part="icon"]/i[@data-icon]')->length);
        $this->assertSame('yes', $this->root($html)->getAttribute('data-test'));
        $this->assertContains('w-56', explode(' ', $this->root($html)->getAttribute('class')));
    }

    // Tooltip ---------------------------------------------------------------------------------------------

    public function test_tooltip_content_is_in_the_markup_and_hidden(): void
    {
        $html = $this->render('<x-ispa::tooltip title="Copy the link"><x-ispa::button>Copy</x-ispa::button></x-ispa::tooltip>');
        $dom = $this->dom($html);
        $tip = $this->panel($html);

        $this->assertSame('tooltip', $tip->getAttribute('role'));
        $this->assertTrue($tip->hasAttribute('hidden'));
        $this->assertSame('Copy the link', trim($tip->textContent));
        $this->assertNotSame('', $tip->getAttribute('id'));
        $this->assertSame('Copy', trim($dom->query('//*[@data-part="trigger"]//button')->item(0)->textContent));
        $this->assertStringContainsString('ispaPopover(', $this->root($html)->getAttribute('x-data'));
        $this->assertStringContainsString('"focus"', $this->root($html)->getAttribute('x-data'));
        $this->assertStringContainsString('"describe":true', $this->root($html)->getAttribute('x-data'));
        $this->assertStringNotContainsString('x-cloak', $html);
    }

    public function test_tooltip_title_slot_and_distinct_ids(): void
    {
        $html = $this->render('<x-ispa::tooltip><x-slot:title>Seats: <strong>3</strong></x-slot:title><span>A</span></x-ispa::tooltip><x-ispa::tooltip title="Two"><span>B</span></x-ispa::tooltip>');
        $dom = $this->dom($html);
        $tips = $dom->query('//*[@role="tooltip"]');
        $this->assertSame(2, $tips->length);
        $this->assertNotSame($tips->item(0)->getAttribute('id'), $tips->item(1)->getAttribute('id'));
        $this->assertSame(1, $dom->query('//*[@role="tooltip"]/strong')->length);
    }

    public function test_tooltip_passes_placement_and_delay(): void
    {
        $config = $this->root($this->render('<x-ispa::tooltip title="x" placement="bottom" :mouse-enter-delay="0.5"><span>A</span></x-ispa::tooltip>'))->getAttribute('x-data');
        $this->assertStringContainsString('"placement":"bottom"', $config);
        $this->assertStringContainsString('"enterDelay":0.5', $config);
    }

    // Popover ---------------------------------------------------------------------------------------------

    public function test_popover_renders_title_and_content_in_a_hidden_dialog(): void
    {
        $html = $this->render('<x-ispa::popover title="Columns" trigger="click"><x-slot:content><p>Choose columns.</p></x-slot:content><x-ispa::button>Open</x-ispa::button></x-ispa::popover>');
        $dom = $this->dom($html);
        $panel = $this->panel($html);

        $this->assertSame('dialog', $panel->getAttribute('role'));
        $this->assertTrue($panel->hasAttribute('hidden'));
        $title = $dom->query('//*[@data-part="title"]')->item(0);
        $this->assertSame('Columns', trim($title->textContent));
        $this->assertSame($title->getAttribute('id'), $panel->getAttribute('aria-labelledby'));
        $this->assertSame('Choose columns.', trim($dom->query('//*[@data-part="content"]')->item(0)->textContent));
        $this->assertStringContainsString('"click"', $this->root($html)->getAttribute('x-data'));
        $this->assertStringContainsString('"describe":false', $this->root($html)->getAttribute('x-data'));
    }

    public function test_popover_without_a_title_has_no_label_and_takes_overlay_class_and_style(): void
    {
        $html = $this->render('<x-ispa::popover overlay-class-name="w-96 extra" :overlay-style="[\'max-width\' => \'20rem\']"><x-slot:content>Hi</x-slot:content><span>A</span></x-ispa::popover>');
        $panel = $this->panel($html);
        $this->assertFalse($panel->hasAttribute('aria-labelledby'));
        $this->assertContains('w-96', explode(' ', $panel->getAttribute('class')));
        $this->assertStringContainsString('max-width: 20rem !important', $panel->getAttribute('style'));
        $this->assertSame(0, $this->dom($html)->query('//*[@data-part="title"]')->length);
    }

    public function test_popover_instances_have_distinct_ids(): void
    {
        $one = '<x-ispa::popover title="A"><x-slot:content>a</x-slot:content><span>1</span></x-ispa::popover>';
        $dom = $this->dom($this->render($one.$one));
        $panels = $dom->query('//*[@role="dialog"]');
        $this->assertNotSame($panels->item(0)->getAttribute('id'), $panels->item(1)->getAttribute('id'));
        $this->assertNotSame($panels->item(0)->getAttribute('aria-labelledby'), $panels->item(1)->getAttribute('aria-labelledby'));
    }

    // Popconfirm ------------------------------------------------------------------------------------------

    private function popconfirm(string $attributes = ''): string
    {
        return $this->render('<x-ispa::popconfirm title="Delete the tag?" description="Posts keep their other tags." '.$attributes.'><x-ispa::button>Delete</x-ispa::button></x-ispa::popconfirm>');
    }

    public function test_popconfirm_renders_a_hidden_dialog_with_ok_and_cancel(): void
    {
        $html = $this->popconfirm();
        $dom = $this->dom($html);
        $panel = $this->panel($html);

        $this->assertSame('dialog', $panel->getAttribute('role'));
        $this->assertTrue($panel->hasAttribute('hidden'));
        $this->assertStringNotContainsString('x-cloak', $html);
        $title = $dom->query('//*[@data-part="title"]')->item(0);
        $this->assertSame('Delete the tag?', trim($title->textContent));
        $this->assertSame($title->getAttribute('id'), $panel->getAttribute('aria-labelledby'));
        $description = $dom->query('//*[@data-part="description"]')->item(0);
        $this->assertSame($description->getAttribute('id'), $panel->getAttribute('aria-describedby'));
        $this->assertSame('OK', trim($dom->query('//button[@data-part="ok"]')->item(0)->textContent));
        $this->assertSame('Cancel', trim($dom->query('//button[@data-part="cancel"]')->item(0)->textContent));
        // The buttons never submit a form around the popconfirm.
        $this->assertSame('button', $dom->query('//button[@data-part="ok"]')->item(0)->getAttribute('type'));
        $this->assertSame('button', $dom->query('//button[@data-part="cancel"]')->item(0)->getAttribute('type'));
    }

    public function test_popconfirm_texts_follow_the_language_and_the_props(): void
    {
        app()->setLocale('vi');
        $dom = $this->dom($this->popconfirm());
        $this->assertSame('Đồng ý', trim($dom->query('//button[@data-part="ok"]')->item(0)->textContent));
        $this->assertSame('Hủy', trim($dom->query('//button[@data-part="cancel"]')->item(0)->textContent));
        app()->setLocale('en');

        $dom = $this->dom($this->popconfirm('ok-text="Remove" cancel-text="Keep" ok-type="danger"'));
        $this->assertSame('Remove', trim($dom->query('//button[@data-part="ok"]')->item(0)->textContent));
        $this->assertSame('Keep', trim($dom->query('//button[@data-part="cancel"]')->item(0)->textContent));
        $this->assertStringContainsString('text-danger-ink', $dom->query('//button[@data-part="ok"]')->item(0)->getAttribute('class'));
        $this->assertStringContainsString('text-danger', $dom->query('//*[@data-part="icon"]')->item(0)->getAttribute('class'));
        // The script starts a destructive question on Cancel: it is told so.
        $this->assertStringContainsString('"danger":true', $dom->query('//*[@x-data]')->item(0)->getAttribute('x-data'));
    }

    public function test_popconfirm_without_a_description_has_no_description_id(): void
    {
        $html = $this->render('<x-ispa::popconfirm title="Sure?"><x-ispa::button>Go</x-ispa::button></x-ispa::popconfirm>');
        $this->assertFalse($this->panel($html)->hasAttribute('aria-describedby'));
        $this->assertSame(0, $this->dom($html)->query('//*[@data-part="description"]')->length);
    }

    public function test_popconfirm_open_disabled_and_ok_button_props(): void
    {
        $html = $this->popconfirm(':open="true" :disabled="true" placement="bottomLeft" :ok-button-props="[\'disabled\' => true]"');
        $config = $this->root($html)->getAttribute('x-data');
        $this->assertFalse($this->panel($html)->hasAttribute('hidden'));
        $this->assertStringContainsString('"disabled":true', $config);
        $this->assertStringContainsString('bottomLeft', $config);
        $this->assertTrue($this->dom($html)->query('//button[@data-part="ok"]')->item(0)->hasAttribute('disabled'));
    }

    public function test_popconfirm_instances_have_distinct_ids(): void
    {
        $dom = $this->dom($this->popconfirm().$this->popconfirm());
        $panels = $dom->query('//*[@role="dialog"]');
        $this->assertSame(2, $panels->length);
        $this->assertNotSame($panels->item(0)->getAttribute('id'), $panels->item(1)->getAttribute('id'));
        $this->assertNotSame($panels->item(0)->getAttribute('aria-labelledby'), $panels->item(1)->getAttribute('aria-labelledby'));
    }

    public function test_popconfirm_inside_a_form_keeps_its_submit_button_in_the_page(): void
    {
        $html = $this->render('<form method="post" action="/tags/1"><x-ispa::popconfirm title="Delete?"><x-ispa::button native-type="submit" name="intent" value="delete">Delete</x-ispa::button></x-ispa::popconfirm></form>');
        $dom = $this->dom($html);
        $submit = $dom->query('//form//*[@data-part="trigger"]//button[@type="submit"]')->item(0);
        $this->assertInstanceOf(DOMElement::class, $submit);
        $this->assertSame('delete', $submit->getAttribute('value'));
    }

    public function test_menu_item_drops_an_address_that_runs_code(): void
    {
        $dom = $this->dom($this->render('<x-ispa::menu><x-ispa::menu-item key="bad" href="javascript:alert(1)">Bad</x-ispa::menu-item></x-ispa::menu>'));
        $this->assertSame(0, $dom->query('//*[@href]')->length);
        $this->assertSame(1, $dom->query('//li[@role="menuitem"]')->length);
    }
}
