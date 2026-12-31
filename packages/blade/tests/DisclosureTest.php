<?php

namespace IspaTech\Element\Blade\Tests;

use DOMElement;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Blade;

/** Collapse, tabs and pagination: what the server renders with no JavaScript. */
class DisclosureTest extends TestCase
{
    private function visit(string $uri): void
    {
        $this->app->instance('request', Request::create($uri));
    }

    /** The visible text of every page item, in order (the page numbers and the jump marks). */
    private function itemTexts(string $html): array
    {
        $dom = $this->dom($html);

        return array_map(fn (DOMElement $el) => trim($el->textContent), iterator_to_array($dom->query('//*[@data-part="item" or @data-part="jump-prev" or @data-part="jump-next"]')));
    }

    private function tabs(string $attributes = ''): string
    {
        return $this->render("<x-ispa::tabs aria-label=\"Account\" {$attributes}>"
            .'<x-ispa::tab-panel key="profile" tab="Profile"><p>Profile body</p></x-ispa::tab-panel>'
            .'<x-ispa::tab-panel key="billing" tab="Billing" disabled><p>Billing body</p></x-ispa::tab-panel>'
            .'<x-ispa::tab-panel key="team"><x-slot:tab>Team <b>3</b></x-slot:tab><p>Team body</p></x-ispa::tab-panel>'
            .'</x-ispa::tabs>');
    }

    // Pagination.

    public function test_pagination_links_keep_the_other_query_params_and_mark_the_current_page_with_aria_current_page(): void
    {
        $this->visit('/items?q=red+shoes&sort=name&page=3');
        $html = $this->render('<x-ispa::pagination :total="95" />');
        $dom = $this->dom($html);

        $this->assertSame('nav', $this->root($html)->tagName);
        $this->assertSame('Pagination', $this->root($html)->getAttribute('aria-label'));

        $current = $dom->query('//a[@aria-current="page"]');
        $this->assertSame(1, $current->length);
        $this->assertSame('3', trim($current->item(0)->textContent));

        $href = $dom->query('//a[@data-part="item" and normalize-space()="4"]')->item(0)->getAttribute('href');
        parse_str((string) parse_url($href, PHP_URL_QUERY), $query);
        $this->assertSame(['q' => 'red shoes', 'sort' => 'name', 'page' => '4'], $query);

        // Previous and next point one page away, and carry the same params.
        parse_str((string) parse_url($dom->query('//a[@data-part="prev"]')->item(0)->getAttribute('href'), PHP_URL_QUERY), $prev);
        parse_str((string) parse_url($dom->query('//a[@data-part="next"]')->item(0)->getAttribute('href'), PHP_URL_QUERY), $next);
        $this->assertSame('2', $prev['page']);
        $this->assertSame('4', $next['page']);
        $this->assertSame('name', $next['sort']);
        $this->assertSame('Previous page', $dom->query('//a[@data-part="prev"]')->item(0)->getAttribute('aria-label'));
    }

    public function test_pagination_page_list_and_jumps_follow_the_contract(): void
    {
        $this->visit('/items?page=1');
        $this->assertSame(['1', '2', '3', '4', '5', '•••', '20'], $this->itemTexts($this->render('<x-ispa::pagination :total="200" />')));

        $this->visit('/items?page=6');
        $html = $this->render('<x-ispa::pagination :total="200" />');
        $this->assertSame(['1', '•••', '4', '5', '6', '7', '8', '•••', '20'], $this->itemTexts($html));
        // The jump marks go five pages away and say so.
        $dom = $this->dom($html);
        $this->assertStringContainsString('page=1', $dom->query('//a[@data-part="jump-prev"]')->item(0)->getAttribute('href'));
        $this->assertStringContainsString('page=11', $dom->query('//a[@data-part="jump-next"]')->item(0)->getAttribute('href'));
        $this->assertSame('Next 5 pages', $dom->query('//a[@data-part="jump-next"]')->item(0)->getAttribute('aria-label'));

        $this->visit('/items?page=20');
        $this->assertSame(['1', '•••', '16', '17', '18', '19', '20'], $this->itemTexts($this->render('<x-ispa::pagination :total="200" />')));

        // Fewer items: three pages each side of the current one, jumps of three.
        $this->visit('/items?page=6');
        $html = $this->render('<x-ispa::pagination :total="200" show-less-items />');
        $this->assertSame(['1', '•••', '5', '6', '7', '•••', '20'], $this->itemTexts($html));
        $this->assertSame('Next 3 pages', $this->dom($html)->query('//a[@data-part="jump-next"]')->item(0)->getAttribute('aria-label'));
    }

    public function test_pagination_ends_are_not_links_and_a_page_param_can_be_renamed(): void
    {
        $this->visit('/items?p=1');
        $html = $this->render('<x-ispa::pagination :total="30" param="p" />');
        $dom = $this->dom($html);
        $this->assertSame(0, $dom->query('//a[@data-part="prev"]')->length);
        $prev = $dom->query('//*[@data-part="prev"]')->item(0);
        $this->assertSame('true', $prev->getAttribute('aria-disabled'));
        $this->assertStringContainsString('p=2', $dom->query('//a[@data-part="next"]')->item(0)->getAttribute('href'));

        // No items: one disabled page 1 and nothing to go to.
        $html = $this->render('<x-ispa::pagination :total="0" />');
        $dom = $this->dom($html);
        $this->assertSame(0, $dom->query('//a')->length);
        $this->assertSame('1', trim($dom->query('//*[@data-part="item"]')->item(0)->textContent));
    }

    public function test_pagination_model_value_wins_over_the_query_and_is_limited_to_the_pages(): void
    {
        $this->visit('/items?page=2');
        $dom = $this->dom($this->render('<x-ispa::pagination :model-value="4" :total="95" />'));
        $this->assertSame('4', trim($dom->query('//*[@aria-current="page"]')->item(0)->textContent));

        $dom = $this->dom($this->render('<x-ispa::pagination :model-value="99" :total="95" />'));
        $this->assertSame('10', trim($dom->query('//*[@aria-current="page"]')->item(0)->textContent));
    }

    public function test_pagination_total_text_and_size_changer_work_in_a_plain_form(): void
    {
        $this->visit('/items?q=a&page=2&per_page=20');
        $html = $this->render('<x-ispa::pagination :total="95" :page-size="20" show-size-changer :show-total="fn ($total, $range) => $range[0].\'-\'.$range[1].\' of \'.$total" />');
        $dom = $this->dom($html);

        $this->assertSame('21-40 of 95', trim($dom->query('//*[@data-part="total"]')->item(0)->textContent));

        $form = $dom->query('//form')->item(0);
        $this->assertSame('get', strtolower($form->getAttribute('method')));
        $select = $dom->query('//select[@name="per_page"]')->item(0);
        $this->assertSame('Page size', $select->getAttribute('aria-label'));
        $this->assertSame('20', $dom->query('.//option[@selected]', $select)->item(0)->getAttribute('value'));
        $this->assertSame('20 / page', trim($dom->query('.//option[@selected]', $select)->item(0)->textContent));
        // The other query params ride along as hidden inputs; the size is the select's own, and the page is left out, so a new size goes to page 1.
        $hidden = [];
        foreach ($dom->query('//form//input[@type="hidden"]') as $input) {
            $hidden[$input->getAttribute('name')] = $input->getAttribute('value');
        }
        $this->assertSame(['q' => 'a'], $hidden);

        // The size changer shows by itself above 50 items, and not below.
        $this->assertSame(1, $this->dom($this->render('<x-ispa::pagination :total="95" />'))->query('//select')->length);
        $this->assertSame(0, $this->dom($this->render('<x-ispa::pagination :total="40" />'))->query('//select')->length);
        // A page size outside the list is added to it.
        $dom = $this->dom($this->render('<x-ispa::pagination :total="95" :page-size="25" />'));
        $this->assertSame(['10', '20', '25', '50', '100'], array_map(fn (DOMElement $o) => $o->getAttribute('value'), iterator_to_array($dom->query('//option'))));
    }

    public function test_pagination_keep_on_resize_names_a_page_that_exists_for_every_size(): void
    {
        $form = function (string $uri, string $attributes): array {
            $this->visit($uri);
            $dom = $this->dom($this->render("<x-ispa::pagination {$attributes} />"));
            $page = $dom->query('//form//input[@type="hidden" and @name="page"]');
            // Without JavaScript the form is sent as it is: page 1.
            $this->assertSame(1, $page->length);
            $this->assertSame('1', $page->item(0)->getAttribute('value'));
            $this->assertSame('send()', $dom->query('//form')->item(0)->getAttribute('x-on:change'));
            $this->assertSame(1, preg_match('/^ispaPageSize\((.+)\)$/', $dom->query('//form')->item(0)->getAttribute('x-data'), $found));
            $config = json_decode(str_replace("'", '"', $found[1]), true);
            $this->assertSame('per_page', $config['param']);

            return $config['pages'];
        };

        $this->assertSame([10 => 5, 20 => 3, 50 => 1, 100 => 1], $form('/items?q=a&page=5', ':total="95" keep-on-resize="item"'));
        $this->assertSame([10 => 5, 20 => 5, 50 => 2, 100 => 1], $form('/items?q=a&page=5', ':total="95" keep-on-resize="page"'));
        // The last page, a total that shrank under the page of the address, and no items at all.
        $this->assertSame([10 => 10, 20 => 5, 50 => 2, 100 => 1], $form('/items?page=10', ':total="95" keep-on-resize="page"'));
        $this->assertSame([10 => 2, 20 => 1, 50 => 1, 100 => 1], $form('/items?page=9', ':total="12" show-size-changer keep-on-resize="item"'));
        $this->assertSame([10 => 1, 20 => 1, 50 => 1, 100 => 1], $form('/items?page=5', ':total="0" show-size-changer keep-on-resize="page"'));
        // The table hands the option on.
        $this->visit('/items?page=5');
        $rows = array_map(fn (int $id) => ['key' => $id], range(1, 95));
        $table = Blade::render('<x-ispa::table :columns="[]" :data-source="$rows" :pagination="[\'showSizeChanger\' => true, \'keepOnResize\' => \'item\']" />', ['rows' => $rows]);
        $this->assertStringContainsString("'pages':{'10':5,'20':3,'50':1,'100':1}", $table);
        $this->visit('/items?page=5');
        $this->assertStringNotContainsString("'pages':{", $this->render('<x-ispa::pagination :total="95" keep-on-resize="nonsense" />'));
    }

    public function test_pagination_simple_mode_posts_the_typed_page(): void
    {
        $this->visit('/items?sort=name&page=2');
        $html = $this->render('<x-ispa::pagination :total="50" size="xs" simple />');
        $dom = $this->dom($html);
        $input = $dom->query('//form//input[@name="page"][@type="text" or @type="number"]')->item(0);
        $this->assertSame('2', $input->getAttribute('value'));
        $this->assertSame('/ 5', trim($dom->query('//*[@data-part="simple"]/span')->item(0)->textContent));
        $this->assertSame('name', $dom->query('//form//input[@type="hidden" and @name="sort"]')->item(0)->getAttribute('value'));
        $this->assertSame(0, $dom->query('//*[@data-part="item"]')->length);
        $this->assertStringContainsString('h-6', $html);
    }

    public function test_pagination_xs_is_larger_on_a_touch_device(): void
    {
        $this->visit('/items');
        $xs = $this->render('<x-ispa::pagination :total="95" size="xs" />');
        $this->assertStringContainsString('h-6 min-w-6 pointer-coarse:h-8 pointer-coarse:min-w-8', $xs);
        $this->assertStringContainsString('w-28 pointer-coarse:min-h-8', $xs);
        $this->assertStringNotContainsString('pointer-coarse:min-h-8', $this->render('<x-ispa::pagination :total="95" />'));
    }

    public function test_pagination_disabled_has_no_links(): void
    {
        $this->visit('/items?page=2');
        $dom = $this->dom($this->render('<x-ispa::pagination :total="95" disabled />'));
        $this->assertSame(0, $dom->query('//a')->length);
        $this->assertSame('true', $dom->query('//*[@data-part="next"]')->item(0)->getAttribute('aria-disabled'));
    }

    // Collapse.

    public function test_collapse_panels_are_details_and_the_open_one_has_open(): void
    {
        $html = $this->render('<x-ispa::collapse :model-value="[\'b\']">'
            .'<x-ispa::collapse-panel key="a" header="Shipping"><p>Ships in two days.</p></x-ispa::collapse-panel>'
            .'<x-ispa::collapse-panel key="b"><x-slot:header>Bill<i>ing</i></x-slot:header><x-slot:extra>3 invoices</x-slot:extra><p>Monthly.</p></x-ispa::collapse-panel>'
            .'<x-ispa::collapse-panel key="c" header="Returns"><p>Thirty days.</p></x-ispa::collapse-panel>'
            .'</x-ispa::collapse>');
        $dom = $this->dom($html);

        $details = $dom->query('//details');
        $this->assertSame(3, $details->length);
        $this->assertSame([false, true, false], array_map(fn (DOMElement $d) => $d->hasAttribute('open'), iterator_to_array($details)));
        $this->assertSame(['a', 'b', 'c'], array_map(fn (DOMElement $d) => $d->getAttribute('data-key'), iterator_to_array($details)));
        $this->assertSame(3, $dom->query('//details/summary')->length);
        $this->assertSame('Shipping', trim($dom->query('//details[1]//*[@data-part="header-text"]')->item(0)->textContent));
        $this->assertSame(1, $dom->query('//details[2]//*[@data-part="header-text"]/i')->length);
        $this->assertSame('3 invoices', trim($dom->query('//details[2]//*[@data-part="extra"]')->item(0)->textContent));
        // The content is in the page even while its panel is closed.
        $this->assertStringContainsString('Ships in two days.', $html);
        // No key: the position is the key, and a bare string opens one panel.
        $html = $this->render('<x-ispa::collapse model-value="1"><x-ispa::collapse-panel header="One">1</x-ispa::collapse-panel><x-ispa::collapse-panel header="Two">2</x-ispa::collapse-panel></x-ispa::collapse>');
        $this->assertSame([false, true], array_map(fn (DOMElement $d) => $d->hasAttribute('open'), iterator_to_array($this->dom($html)->query('//details'))));
    }

    public function test_collapse_accordion_keeps_one_open_and_binds_alpine(): void
    {
        $html = $this->render('<x-ispa::collapse accordion :model-value="[\'a\', \'b\']">'
            .'<x-ispa::collapse-panel key="a" header="First">A</x-ispa::collapse-panel>'
            .'<x-ispa::collapse-panel key="b" header="Second">B</x-ispa::collapse-panel>'
            .'</x-ispa::collapse>');
        $dom = $this->dom($html);
        $this->assertSame([true, false], array_map(fn (DOMElement $d) => $d->hasAttribute('open'), iterator_to_array($dom->query('//details'))));
        $this->assertStringContainsString('ispaCollapse', $this->root($html)->getAttribute('x-data'));
        // The native `name` makes the browser close the others even before Alpine starts.
        $names = array_unique(array_map(fn (DOMElement $d) => $d->getAttribute('name'), iterator_to_array($dom->query('//details'))));
        $this->assertCount(1, $names);
        $this->assertNotSame('', $names[0]);

        // Not an accordion: no shared name (the panels stay independent). Alpine is still on the root, for the `change` event
        // a page listens to (the open keys).
        $plain = $this->render('<x-ispa::collapse><x-ispa::collapse-panel key="a" header="First">A</x-ispa::collapse-panel></x-ispa::collapse>');
        $this->assertStringContainsString("'accordion':false", $this->root($plain)->getAttribute('x-data'));
        $this->assertFalse($this->dom($plain)->query('//details')->item(0)->hasAttribute('name'));
    }

    public function test_collapse_looks(): void
    {
        $panel = '<x-ispa::collapse-panel key="a" header="First">A</x-ispa::collapse-panel>';
        $framed = $this->root($this->render("<x-ispa::collapse>{$panel}</x-ispa::collapse>"))->getAttribute('class');
        $this->assertStringContainsString('border', $framed);
        $this->assertStringContainsString('bg-surface-sunken', $framed);

        $ghost = $this->root($this->render("<x-ispa::collapse ghost>{$panel}</x-ispa::collapse>"))->getAttribute('class');
        $this->assertStringContainsString('bg-transparent', $ghost);
        $this->assertStringNotContainsString('bg-surface-sunken', $ghost);

        $loose = $this->root($this->render("<x-ispa::collapse :bordered=\"false\">{$panel}</x-ispa::collapse>"))->getAttribute('class');
        $this->assertStringNotContainsString('border-border', $loose);

        $lg = $this->render("<x-ispa::collapse size=\"lg\" class=\"mt-4\">{$panel}</x-ispa::collapse>");
        $this->assertStringContainsString('px-6 py-4', $lg);
        $this->assertStringContainsString('mt-4', $this->root($lg)->getAttribute('class'));
    }

    // Tabs.

    public function test_tabs_carry_role_tablist_tab_tabpanel_and_only_the_active_panel_is_visible(): void
    {
        $html = $this->tabs();
        $dom = $this->dom($html);

        $list = $dom->query('//*[@role="tablist"]');
        $this->assertSame(1, $list->length);
        $this->assertSame('Account', $list->item(0)->getAttribute('aria-label'));
        $this->assertFalse($this->root($html)->hasAttribute('aria-label'));

        $tabs = $dom->query('//*[@role="tab"]');
        $this->assertSame(3, $tabs->length);
        $this->assertSame(['true', 'false', 'false'], array_map(fn (DOMElement $t) => $t->getAttribute('aria-selected'), iterator_to_array($tabs)));
        $this->assertSame('Profile', trim($tabs->item(0)->textContent));
        $this->assertSame(1, $dom->query('//*[@role="tab"][3]/b')->length);
        $this->assertSame('true', $tabs->item(1)->getAttribute('aria-disabled'));

        $panels = $dom->query('//*[@role="tabpanel"]');
        $this->assertSame(3, $panels->length);
        $this->assertSame([false, true, true], array_map(fn (DOMElement $p) => $p->hasAttribute('hidden'), iterator_to_array($panels)));
        // The tab and its panel point at each other.
        foreach ([0, 1, 2] as $i) {
            $this->assertSame($panels->item($i)->getAttribute('id'), $tabs->item($i)->getAttribute('aria-controls'));
            $this->assertSame($tabs->item($i)->getAttribute('id'), $panels->item($i)->getAttribute('aria-labelledby'));
        }
        // Content of the other panels is in the page too, so Alpine can show it with no request.
        $this->assertStringContainsString('Team body', $html);
    }

    public function test_tabs_without_autoplay_have_no_button_and_no_timer_and_no_autoplay_config(): void
    {
        $html = $this->tabs();
        $this->assertStringNotContainsString('data-part="autoplay"', $html);
        $this->assertStringNotContainsString('data-part="timer"', $html);
        $this->assertStringNotContainsString('autoplay', $this->root($html)->getAttribute('x-data'));
    }

    public function test_tabs_with_autoplay_render_a_hidden_pause_button_beside_the_bar_and_a_hidden_timer_in_each_tab(): void
    {
        $html = $this->tabs('autoplay :interval="3000"');
        $dom = $this->dom($html);
        $root = $this->root($html);
        $this->assertStringContainsString("'autoplay':true", $root->getAttribute('x-data'));
        $this->assertStringContainsString("'interval':3000", $root->getAttribute('x-data'));

        // The button is a sibling of the tab bar (the bar holds only tabs), and stays hidden until the script runs.
        $button = $dom->query('//button[@data-part="autoplay"]');
        $this->assertSame(1, $button->length);
        $this->assertTrue($button->item(0)->hasAttribute('hidden'));
        $this->assertSame('button', $button->item(0)->getAttribute('type'));
        $this->assertSame('false', $button->item(0)->getAttribute('aria-pressed'));
        $this->assertSame('Pause', $button->item(0)->getAttribute('aria-label'));
        $this->assertSame('Pause', $button->item(0)->getAttribute('data-pause-label'));
        $this->assertSame('Play', $button->item(0)->getAttribute('data-play-label'));
        $this->assertSame(0, $dom->query('//*[@role="tablist"]//*[@data-part="autoplay"]')->length);

        $timers = $dom->query('//*[@role="tab"]/*[@data-part="timer"]');
        $this->assertSame(3, $timers->length);
        foreach ($timers as $timer) {
            $this->assertTrue($timer->hasAttribute('hidden'));
            $this->assertSame('true', $timer->getAttribute('aria-hidden'));
        }
    }

    public function test_tabs_autoplay_texts_follow_the_language(): void
    {
        app()->setLocale('vi');
        $dom = $this->dom($this->tabs('autoplay'));
        $button = $dom->query('//button[@data-part="autoplay"]')->item(0);
        $this->assertSame('Tạm dừng', $button->getAttribute('aria-label'));
        $this->assertSame('Phát', $button->getAttribute('data-play-label'));
    }

    public function test_tabs_work_without_javascript(): void
    {
        $this->visit('/account?tab=team&x=1');
        $html = $this->tabs('query="tab"');
        $dom = $this->dom($html);

        // The server picks the active tab from the query; each tab is a link that sets it and keeps the other params.
        $tabs = $dom->query('//a[@role="tab"]');
        $this->assertSame(['false', 'false', 'true'], array_map(fn (DOMElement $t) => $t->getAttribute('aria-selected'), iterator_to_array($tabs)));
        $href = $tabs->item(0)->getAttribute('href');
        parse_str((string) parse_url($href, PHP_URL_QUERY), $query);
        $this->assertSame(['tab' => 'profile', 'x' => '1'], $query);
        // The panel ids are new in every response, so the link points at the root, whose id stays the same.
        $this->assertSame($this->root($html)->getAttribute('id'), (string) parse_url($href, PHP_URL_FRAGMENT));
        $this->assertSame('ispa-tabs-tab', $this->root($html)->getAttribute('id'));
        // The address cannot choose a disabled tab.
        $this->visit('/account?tab=billing');
        $this->assertSame('true', $this->dom($this->tabs('query="tab"'))->query('//a[@role="tab"]')->item(0)->getAttribute('aria-selected'));
        $this->visit('/account?tab=team&x=1');
        // A disabled tab is not a link.
        $this->assertFalse($tabs->item(1)->hasAttribute('href'));
        // No tabindex of -1 before Alpine starts: every tab can be reached with Tab.
        $this->assertStringNotContainsString('tabindex="-1"', $dom->query('//*[@role="tablist"]')->item(0)->ownerDocument->saveHTML($dom->query('//*[@role="tablist"]')->item(0)));

        // Without a query param the link is the panel's own anchor.
        $this->visit('/account');
        $dom = $this->dom($this->tabs());
        $this->assertSame('#'.$dom->query('//*[@role="tabpanel"]')->item(0)->getAttribute('id'), $dom->query('//a[@role="tab"]')->item(0)->getAttribute('href'));
    }

    public function test_tabs_active_key_and_defaults(): void
    {
        $this->visit('/account?tab=nope');
        $active = fn (string $html) => array_map(fn (DOMElement $t) => $t->getAttribute('aria-selected'), iterator_to_array($this->dom($html)->query('//*[@role="tab"]')));

        // Nothing given: the first enabled tab. An unknown key in the query falls back to it.
        $this->assertSame(['true', 'false', 'false'], $active($this->tabs('query="tab"')));
        $this->assertSame(['false', 'false', 'true'], $active($this->tabs('model-value="team"')));
        // A disabled tab cannot be the first one chosen by default.
        $html = $this->render('<x-ispa::tabs><x-ispa::tab-panel key="a" tab="A" disabled>a</x-ispa::tab-panel><x-ispa::tab-panel key="b" tab="B">b</x-ispa::tab-panel></x-ispa::tabs>');
        $this->assertSame(['false', 'true'], $active($html));
        // A panel without a key gets its position.
        $html = $this->render('<x-ispa::tabs model-value="1"><x-ispa::tab-panel tab="A">a</x-ispa::tab-panel><x-ispa::tab-panel tab="B">b</x-ispa::tab-panel></x-ispa::tabs>');
        $this->assertSame(['false', 'true'], $active($html));
    }

    public function test_tabs_carry_alpine_and_the_looks(): void
    {
        $html = $this->tabs('class="mt-4" model-value="team"');
        $root = $this->root($html);
        $this->assertStringContainsString('ispaTabs', $root->getAttribute('x-data'));
        $this->assertStringContainsString('mt-4', $root->getAttribute('class'));
        $this->assertSame('', $root->getAttribute('aria-label'));

        $line = $this->dom($html)->query('//*[@role="tab"]')->item(0)->getAttribute('class');
        $this->assertStringContainsString('after:h-0.5', $line);
        $this->assertStringContainsString('py-3', $line);

        $card = $this->dom($this->tabs('type="card" size="lg"'))->query('//*[@role="tab"]')->item(0)->getAttribute('class');
        $this->assertStringContainsString('rounded-t-lg', $card);
        $this->assertStringNotContainsString('after:h-0.5', $card);
        $this->assertStringContainsString('py-4', $this->dom($this->tabs('size="lg"'))->query('//*[@role="tab"]')->item(0)->getAttribute('class'));
    }

    public function test_line_tabs_carry_a_hidden_indicator_for_the_expressive_layer(): void
    {
        $dom = $this->dom($this->tabs());
        $indicator = $dom->query('//*[@role="tablist"]/*[@data-part="indicator"]');
        $this->assertSame(1, $indicator->length);
        // Hidden in the markup: without the switch (and without JavaScript) the page renders as before.
        $this->assertTrue($indicator->item(0)->hasAttribute('hidden'));
        $this->assertSame('true', $indicator->item(0)->getAttribute('aria-hidden'));
        $this->assertStringContainsString('translate-x-(--x)', $indicator->item(0)->getAttribute('class'));
        $this->assertStringContainsString('data-ready:transition-[translate,scale]', $indicator->item(0)->getAttribute('class'));
        // While the indicator slides (Alpine sets data-sliding on the bar), the chosen tab drops its own underline.
        $this->assertStringContainsString('group/tabbar', $dom->query('//*[@role="tablist"]')->item(0)->getAttribute('class'));
        $this->assertStringContainsString('group-data-sliding/tabbar:aria-selected:after:bg-transparent', $dom->query('//*[@role="tab"]')->item(0)->getAttribute('class'));

        // Card tabs do not slide, as in i-tabs.
        $this->assertSame(0, $this->dom($this->tabs('type="card"'))->query('//*[@data-part="indicator"]')->length);
    }

    public function test_two_instances_have_distinct_ids(): void
    {
        $html = $this->render($this->tabs().$this->tabs().'<x-ispa::collapse accordion><x-ispa::collapse-panel key="a" header="A">a</x-ispa::collapse-panel></x-ispa::collapse><x-ispa::collapse accordion><x-ispa::collapse-panel key="a" header="A">a</x-ispa::collapse-panel></x-ispa::collapse>');
        $dom = $this->dom($html);

        $ids = array_map(fn (DOMElement $el) => $el->getAttribute('id'), iterator_to_array($dom->query('//*[@id]')));
        $this->assertCount(12, $ids);
        $this->assertSame($ids, array_values(array_unique($ids)), 'an id is used twice on the page');
        $names = array_map(fn (DOMElement $el) => $el->getAttribute('name'), iterator_to_array($dom->query('//details[@name]')));
        $this->assertCount(2, array_unique($names));
    }
}
