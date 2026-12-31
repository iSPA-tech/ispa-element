<?php

namespace IspaTech\Element\Blade\Tests;

use DOMElement;
use DOMXPath;

/** Tree: what the server renders with no JavaScript. */
class TreeTest extends TestCase
{
    private const FILES = [
        ['key' => 'docs', 'title' => 'Documents', 'children' => [
            ['key' => 'docs/a', 'title' => 'Contract.pdf'],
            ['key' => 'docs/b', 'title' => 'Archive', 'children' => [['key' => 'docs/b/1', 'title' => '2025.zip']]],
            ['key' => 'docs/c', 'title' => 'Locked.pdf', 'disabled' => true],
        ]],
        ['key' => 'pics', 'title' => 'Pictures'],
    ];

    private function tree(string $attributes = '', array $data = self::FILES): string
    {
        return $this->render("<x-ispa::tree :tree-data=\"\$data\" aria-label=\"Files\" {$attributes} />", ['data' => $data]);
    }

    private function item(DOMXPath $dom, string $key): DOMElement
    {
        $found = $dom->query('//*[@role="treeitem"][@data-key="'.$key.'"]');
        $this->assertSame(1, $found->length, "treeitem {$key}");

        return $found->item(0);
    }

    /** @return list<string> */
    private function postedKeys(DOMXPath $dom, string $name): array
    {
        $keys = [];
        foreach ($dom->query('//input[@type="hidden"][@name="'.$name.'"][not(@disabled)]') as $input) {
            $keys[] = $input->getAttribute('value');
        }

        return $keys;
    }

    public function test_tree_posts_checked_keys(): void
    {
        $dom = $this->dom($this->tree('checkable name="paths[]" :checked-keys="[\'docs/a\', \'docs/b/1\']"'));
        $this->assertSame(['docs/a', 'docs/b', 'docs/b/1'], $this->postedKeys($dom, 'paths[]'));

        // A parent key stands for everything under it; a tree with no name posts nothing.
        $dom = $this->dom($this->tree('checkable name="paths[]" :checked-keys="[\'pics\']"'));
        $this->assertSame(['pics'], $this->postedKeys($dom, 'paths[]'));
        $dom = $this->dom($this->tree('checkable :checked-keys="[\'pics\']"'));
        $this->assertCount(0, $dom->query('//input[@type="hidden"]'));

        // The same name given without brackets still posts a list.
        $dom = $this->dom($this->tree('checkable name="paths" :checked-keys="[\'docs\']"'));
        $this->assertSame(['docs', 'docs/a', 'docs/b', 'docs/b/1', 'docs/c'], $this->postedKeys($dom, 'paths[]'));
    }

    public function test_the_parent_of_some_checked_children_is_mixed_and_all_checked_is_true(): void
    {
        $dom = $this->dom($this->tree('checkable :checked-keys="[\'docs/a\']"'));
        $this->assertSame('mixed', $this->item($dom, 'docs')->getAttribute('aria-checked'));
        $this->assertSame('true', $this->item($dom, 'docs/a')->getAttribute('aria-checked'));
        $this->assertSame('false', $this->item($dom, 'docs/b')->getAttribute('aria-checked'));
        $this->assertSame('false', $this->item($dom, 'pics')->getAttribute('aria-checked'));

        $dom = $this->dom($this->tree('checkable :checked-keys="[\'docs/a\', \'docs/b/1\', \'docs/c\']"'));
        $this->assertSame('true', $this->item($dom, 'docs/b')->getAttribute('aria-checked'));
        $this->assertSame('true', $this->item($dom, 'docs')->getAttribute('aria-checked'));

        $dom = $this->dom($this->tree());
        $this->assertFalse($this->item($dom, 'docs')->hasAttribute('aria-checked'));
        $this->assertCount(0, $dom->query('//*[@data-part="checkbox"]'));
    }

    public function test_the_tree_is_nested_treeitems_and_groups_with_level_and_expanded(): void
    {
        $html = $this->tree(':default-expanded-keys="[\'docs\']"');
        $dom = $this->dom($html);
        $root = $this->root($html);
        $this->assertSame('tree', $root->getAttribute('role'));
        $this->assertSame('Files', $root->getAttribute('aria-label'));
        $this->assertSame(6, $dom->query('//*[@role="treeitem"]')->length);

        $docs = $this->item($dom, 'docs');
        $this->assertSame('1', $docs->getAttribute('aria-level'));
        $this->assertSame('true', $docs->getAttribute('aria-expanded'));
        $this->assertSame('1', $docs->getAttribute('aria-posinset'));
        $this->assertSame('2', $docs->getAttribute('aria-setsize'));
        $this->assertSame('2', $this->item($dom, 'docs/a')->getAttribute('aria-level'));
        $this->assertSame('3', $this->item($dom, 'docs/b/1')->getAttribute('aria-level'));
        $this->assertSame('3', $this->item($dom, 'docs/c')->getAttribute('aria-posinset'));

        $this->assertSame('false', $this->item($dom, 'docs/b')->getAttribute('aria-expanded'));
        $this->assertFalse($this->item($dom, 'pics')->hasAttribute('aria-expanded'));
        $this->assertFalse($this->item($dom, 'docs/a')->hasAttribute('aria-expanded'));

        // The children of a parent sit in its role=group, which is open for an open parent and hidden for a closed one.
        $groups = $dom->query('//*[@role="treeitem"][@data-key="docs"]/*[@role="group"]');
        $this->assertSame(1, $groups->length);
        $this->assertFalse($groups->item(0)->hasAttribute('hidden'));
        $this->assertSame(3, $dom->query('./*[@role="treeitem"]', $groups->item(0))->length);
        $closed = $dom->query('//*[@data-key="docs/b"]/*[@role="group"]')->item(0);
        $this->assertTrue($closed->hasAttribute('hidden'));
        $this->assertSame('true', $this->item($dom, 'docs/c')->getAttribute('aria-disabled'));
    }

    public function test_default_expand_all_and_expanded_keys_open_nodes_on_the_server(): void
    {
        $dom = $this->dom($this->tree('default-expand-all'));
        $this->assertSame('true', $this->item($dom, 'docs')->getAttribute('aria-expanded'));
        $this->assertSame('true', $this->item($dom, 'docs/b')->getAttribute('aria-expanded'));
        $this->assertCount(0, $dom->query('//*[@role="group"][@hidden]'));

        // `expanded-keys` wins over `default-expand-all`, as in the Vue twin.
        $dom = $this->dom($this->tree('default-expand-all :expanded-keys="[\'docs/b\']"'));
        $this->assertSame('false', $this->item($dom, 'docs')->getAttribute('aria-expanded'));
        $this->assertSame('true', $this->item($dom, 'docs/b')->getAttribute('aria-expanded'));
    }

    public function test_selected_keys_set_aria_selected_and_the_single_tab_stop(): void
    {
        $dom = $this->dom($this->tree(':default-expanded-keys="[\'docs\']" :selected-keys="[\'docs/a\']"'));
        $this->assertSame('true', $this->item($dom, 'docs/a')->getAttribute('aria-selected'));
        $this->assertSame('false', $this->item($dom, 'docs')->getAttribute('aria-selected'));
        $stops = $dom->query('//*[@role="treeitem"][@tabindex="0"]');
        $this->assertSame(1, $stops->length);
        $this->assertSame('docs/a', $stops->item(0)->getAttribute('data-key'));

        // A selected node that is out of sight gives the tab stop to the first row.
        $dom = $this->dom($this->tree(':selected-keys="[\'docs/a\']"'));
        $this->assertSame('docs', $dom->query('//*[@role="treeitem"][@tabindex="0"]')->item(0)->getAttribute('data-key'));
        $this->assertSame(5, $dom->query('//*[@role="treeitem"][@tabindex="-1"]')->length);
    }

    public function test_field_names_and_html_safe_titles(): void
    {
        $data = [['uuid' => 'p1', 'name' => 'Hà <b>Nội</b>', 'kids' => [['uuid' => 'q1', 'name' => 'Quận 1']]]];
        $html = $this->tree(':field-names="[\'key\' => \'uuid\', \'title\' => \'name\', \'children\' => \'kids\']" default-expand-all', $data);
        $dom = $this->dom($html);
        $this->assertSame('Hà <b>Nội</b>', trim($dom->query('//*[@data-key="p1"]/*[@data-part="row"]/*[@data-part="title"]')->item(0)->textContent));
        $this->assertCount(0, $dom->query('//b'));
        $this->assertSame('2', $this->item($dom, 'q1')->getAttribute('aria-level'));
    }

    public function test_show_line_and_block_node_change_the_classes(): void
    {
        $plain = $this->dom($this->tree(':default-expanded-keys="[\'docs\']"'));
        $row = $plain->query('//*[@data-key="docs/a"]/*[@data-part="row"]')->item(0);
        $this->assertContains('w-fit', explode(' ', $row->getAttribute('class')));
        $this->assertCount(0, $plain->query('//*[@data-part="indent"][contains(@class, "border-l")]'));

        $fancy = $this->dom($this->tree('show-line block-node :default-expanded-keys="[\'docs\']"'));
        $row = $fancy->query('//*[@data-key="docs/a"]/*[@data-part="row"]')->item(0);
        $this->assertContains('w-full', explode(' ', $row->getAttribute('class')));
        $this->assertContains('min-h-8', explode(' ', $row->getAttribute('class')));
        $this->assertGreaterThan(0, $fancy->query('//*[@data-part="indent"][contains(@class, "border-l")]')->length);
    }

    public function test_two_instances_have_distinct_ids(): void
    {
        $html = $this->render('<x-ispa::tree :tree-data="$data" aria-label="One" load-url="/a" /><x-ispa::tree :tree-data="$data" aria-label="Two" load-url="/b" />', ['data' => self::FILES]);
        $dom = $this->dom($html);
        $roots = $dom->query('//*[@role="tree"]');
        $this->assertSame(2, $roots->length);
        $this->assertNotSame($roots->item(0)->getAttribute('id'), $roots->item(1)->getAttribute('id'));
        $this->assertNotSame('', $roots->item(0)->getAttribute('id'));
        $ids = array_map(fn (DOMElement $el) => $el->getAttribute('id'), iterator_to_array($dom->query('//*[@id]')));
        $this->assertSame($ids, array_values(array_unique($ids)), 'duplicate ids');
        // A page-given id stays.
        $this->assertSame('mine', $this->root($this->tree('id="mine"'))->getAttribute('id'));
    }

    public function test_load_url_makes_childless_nodes_parents_and_carries_the_loading_pieces(): void
    {
        $html = $this->tree('load-url="/api/districts"', [['key' => 'p1', 'title' => 'Hà Nội'], ['key' => 'p2', 'title' => 'Huế', 'isLeaf' => true]]);
        $dom = $this->dom($html);
        $this->assertSame('false', $this->item($dom, 'p1')->getAttribute('aria-expanded'));
        $this->assertFalse($this->item($dom, 'p2')->hasAttribute('aria-expanded'));
        $this->assertStringContainsString('ispaTree', $this->root($html)->getAttribute('x-data'));
        $this->assertStringContainsString('districts', $this->root($html)->getAttribute('x-data'));
        $spinner = $dom->query('//*[@data-key="p1"]/*[@data-part="row"]//*[@data-part="loading"]')->item(0);
        $this->assertSame('Loading', $spinner->getAttribute('aria-label'));
        $this->assertTrue($spinner->hasAttribute('hidden'));
        $alert = $dom->query('//*[@data-key="p1"]/*[@data-part="row"]//*[@role="alert"]')->item(0);
        $this->assertTrue($alert->hasAttribute('hidden'));
        // The template Alpine clones for loaded children.
        $this->assertSame(1, $dom->query('//template[@data-part="node"]')->length);

        // Without `load-url` a childless node is a leaf unless the data says `isLeaf => false`.
        $dom = $this->dom($this->tree('', [['key' => 'a', 'title' => 'A'], ['key' => 'b', 'title' => 'B', 'isLeaf' => false]]));
        $this->assertFalse($this->item($dom, 'a')->hasAttribute('aria-expanded'));
        $this->assertSame('false', $this->item($dom, 'b')->getAttribute('aria-expanded'));
        $this->assertCount(0, $dom->query('//template'));
    }

    public function test_saved_keys_of_nodes_that_load_later_are_posted(): void
    {
        $data = [['key' => 'a', 'title' => 'A'], ['key' => 'b', 'title' => 'B', 'isLeaf' => true]];
        $posted = function (string $attributes) use ($data): array {
            $dom = $this->dom($this->render('<x-ispa::tree :tree-data="$data" :checked-keys="[\'b\', \'a1\', 7, \'a1\']" '.$attributes.' />', ['data' => $data]));

            return array_map(fn ($el) => $el->getAttribute('name').'='.$el->getAttribute('value').':'.$el->getAttribute('data-part'), iterator_to_array($dom->query('//input[@type="hidden"][not(@disabled)][not(ancestor::template)]')));
        };
        $this->assertSame(['rights[]=a1:', 'rights[]=7:', 'rights[]=b:'], $posted('checkable name="rights" load-url="/api/rights"'));
        // With a script they wait, disabled, for one that knows them: an older one would go on to post a key that was unticked.
        $dom = $this->dom($this->render('<x-ispa::tree :tree-data="$data" :checked-keys="[\'a1\']" checkable name="rights" load-url="/x" />', ['data' => $data]));
        $this->assertTrue($dom->query('//input[@data-part="unloaded"]')->item(0)->hasAttribute('disabled'));
        // The root list is empty, as when it could not be read: nothing can be unticked, so every key stays.
        $empty = $this->dom($this->render('<x-ispa::tree :tree-data="[]" :checked-keys="[\'a\', \'b\']" checkable name="rights" load-url="/x" />'));
        $this->assertSame(['a', 'b'], array_map(fn ($el) => $el->getAttribute('value'), iterator_to_array($empty->query('//input[@name="rights[]"][not(@disabled)]'))));
        $this->assertStringContainsString('No data', $empty->document->textContent);
        // Nothing loads later, so a key without a node is an old one.
        $this->assertSame(['rights[]=b:'], $posted('checkable name="rights"'));
        $this->assertSame([], $posted('checkable load-url="/api/rights"'));
        $this->assertSame([], $posted('name="rights" load-url="/api/rights"'));
    }

    public function test_parent_keys_make_the_parent_of_a_key_that_loads_later_half_checked(): void
    {
        $tree = fn (string $more) => $this->dom($this->render('<x-ispa::tree :tree-data="$data" :checked-keys="[\'9\', \'old\']" checkable load-url="/x" '.$more.' />', ['data' => [['key' => 1, 'title' => 'Books'], ['key' => 2, 'title' => 'Pages']]]));
        // Books (1) > a group that is not loaded either (5) > the saved right (9). Only the way of the saved keys goes to the page.
        $dom = $tree('name="rights" :parent-keys="collect([1 => null, 5 => 1, 9 => 5, 77 => 2])"');
        $root = $dom->query('//*[@role="tree"]')->item(0);
        $this->assertSame('mixed', $this->item($dom, '1')->getAttribute('aria-checked'));
        $this->assertSame('false', $this->item($dom, '2')->getAttribute('aria-checked'));
        $this->assertSame('1', $root->getAttribute('data-unplaced'));
        $this->assertStringContainsString('parentKeys', $root->getAttribute('x-data'));
        $this->assertStringNotContainsString('77', $root->getAttribute('x-data'));
        $dom = $tree('name="rights"');
        $this->assertSame('false', $this->item($dom, '1')->getAttribute('aria-checked'));
        $this->assertSame('2', $dom->query('//*[@role="tree"]')->item(0)->getAttribute('data-unplaced'));
        // Without a name nothing is posted, but the keys are there for the `check` event.
        $dom = $tree('');
        $this->assertSame(2, $dom->query('//input[@data-part="unloaded"][not(@name)]')->length);
        $this->assertSame(0, $dom->query('//noscript')->length);
    }

    public function test_the_switcher_carries_the_expand_and_collapse_names(): void
    {
        $dom = $this->dom($this->tree());
        $switcher = $dom->query('//*[@data-key="docs"]/*[@data-part="row"]/*[@data-part="switcher"]')->item(0);
        $this->assertSame('Expand', $switcher->getAttribute('data-label-expand'));
        $this->assertSame('Collapse', $switcher->getAttribute('data-label-collapse'));
    }

    public function test_without_nodes_it_says_so_or_draws_the_empty_slot(): void
    {
        $dom = $this->dom($this->tree('id="files" class="mine"', []));
        $empty = $dom->query('//*[@data-part="empty"]');
        $this->assertSame(1, $empty->length);
        $this->assertSame('No data', trim($empty->item(0)->textContent));
        $this->assertSame('files', $empty->item(0)->getAttribute('id'));
        $this->assertStringContainsString('mine', $empty->item(0)->getAttribute('class'));
        $this->assertSame(0, $dom->query('//*[@role="tree"]')->length);

        app()->setLocale('vi');
        $this->assertSame('Không có dữ liệu', trim($this->dom($this->tree('', []))->query('//*[@data-part="empty"]')->item(0)->textContent));
        app()->setLocale('en');

        $slot = $this->dom($this->render('<x-ispa::tree :tree-data="[]"><x-slot:empty><b>Nothing here</b></x-slot:empty></x-ispa::tree>'));
        $this->assertSame('Nothing here', $slot->query('//*[@data-part="empty"]/b')->item(0)->textContent);

        $full = $this->dom($this->render('<x-ispa::tree :tree-data="$data"><x-slot:empty>Nothing</x-slot:empty></x-ispa::tree>', ['data' => self::FILES]));
        $this->assertSame(0, $full->query('//*[@data-part="empty"]')->length);
    }
}
