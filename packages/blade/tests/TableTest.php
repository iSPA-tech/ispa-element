<?php

namespace IspaTech\Element\Blade\Tests;

use DOMElement;
use Illuminate\Http\Request;
use Illuminate\Pagination\CursorPaginator;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Pagination\Paginator;

/** The table: sorting links, no-JS selection, header groups, server pages, cell closures, tree rows. */
class TableTest extends TestCase
{
    private function visit(string $uri): void
    {
        $this->app->instance('request', Request::create($uri));
    }

    private function columns(): array
    {
        return [
            ['title' => 'Name', 'dataIndex' => 'name', 'key' => 'name'],
            ['title' => 'Members', 'dataIndex' => 'members', 'key' => 'members', 'sorter' => true, 'align' => 'right'],
        ];
    }

    private function rows(int $count = 3): array
    {
        return array_map(fn (int $n) => ['id' => 'r'.$n, 'name' => 'Parish '.$n, 'members' => 100 * $n], range(1, $count));
    }

    private function table(string $attributes = '', array $data = []): string
    {
        return $this->render('<x-ispa::table :columns="$columns" :data-source="$rows" row-key="id" '.$attributes.' />', $data + ['columns' => $this->columns(), 'rows' => $this->rows()]);
    }

    private function texts(string $html, string $query): array
    {
        return array_map(fn (DOMElement $el) => trim(preg_replace('/\s+/', ' ', $el->textContent)), iterator_to_array($this->dom($html)->query($query)));
    }

    public function test_sort_header_is_a_link_with_the_next_order(): void
    {
        $this->visit('/parishes?q=red&page=2');
        $dom = $this->dom($this->table(':pagination="false"'));
        $link = $dom->query('//th[@data-part="th"]//a')->item(0);
        $this->assertInstanceOf(DOMElement::class, $link);
        parse_str((string) parse_url($link->getAttribute('href'), PHP_URL_QUERY), $query);
        $this->assertSame('members', $query['sort']);
        $this->assertSame('ascend', $query['order']);
        $this->assertSame('red', $query['q'], 'the other params stay');
        $this->assertArrayNotHasKey('page', $query, 'a new order starts on the first page');
        $this->assertSame(__('ispa-element::element.table.sort_asc'), $link->getAttribute('title'));

        $this->visit('/parishes?sort=members&order=ascend');
        $link = $this->dom($this->table(':pagination="false"'))->query('//th[@data-part="th"]//a')->item(0);
        $this->assertStringContainsString('order=descend', $link->getAttribute('href'));
        $this->assertSame(__('ispa-element::element.table.sort_desc'), $link->getAttribute('title'));

        // After descend the cycle ends: the link drops both params.
        $this->visit('/parishes?sort=members&order=descend');
        $link = $this->dom($this->table(':pagination="false"'))->query('//th[@data-part="th"]//a')->item(0);
        $this->assertStringNotContainsString('sort=', $link->getAttribute('href'));
        $this->assertSame(__('ispa-element::element.table.cancel_sort'), $link->getAttribute('title'));
        $this->assertSame(__('ispa-element::element.table.sort', ['column' => 'Members']), $link->getAttribute('aria-label'));
    }

    public function test_sort_param_renames_the_query_param(): void
    {
        $this->visit('/p?by=members&order=ascend');
        $link = $this->dom($this->table('sort-param="by" :pagination="false"'))->query('//th[@data-part="th"]//a')->item(0);
        $this->assertStringContainsString('by=members', $link->getAttribute('href'));
        $this->assertStringContainsString('order=descend', $link->getAttribute('href'));
    }

    public function test_the_sorted_header_has_aria_sort_and_only_sortable_headers_are_links(): void
    {
        $this->visit('/p?sort=members&order=descend');
        $dom = $this->dom($this->table(':pagination="false"'));
        $ths = $dom->query('//th[@data-part="th"]');
        $this->assertFalse($ths->item(0)->hasAttribute('aria-sort'));
        $this->assertSame('descending', $ths->item(1)->getAttribute('aria-sort'));
        $this->assertSame(0, $dom->query('//th[@data-part="th"][1]//a')->length);

        $this->visit('/p?sort=members&order=ascend');
        $this->assertSame('ascending', $this->dom($this->table())->query('//th[@data-part="th"]')->item(1)->getAttribute('aria-sort'));
    }

    public function test_selection_posts_checked_row_keys(): void
    {
        $html = $this->table(':row-selection="true" :pagination="false"');
        $dom = $this->dom($html);
        $boxes = $dom->query('//tr[@data-part="row"]//input[@type="checkbox"]');
        $this->assertSame(3, $boxes->length);
        foreach ($boxes as $i => $box) {
            $this->assertSame('selected[]', $box->getAttribute('name'));
            $this->assertSame('r'.($i + 1), $box->getAttribute('value'));
            $this->assertSame(__('ispa-element::element.table.select_row'), $box->getAttribute('aria-label'));
        }
        $all = $dom->query('//th[@data-part="selection"]//input[@type="checkbox"]')->item(0);
        $this->assertSame(__('ispa-element::element.table.select_all'), $all->getAttribute('aria-label'));
        $this->assertSame('', $all->getAttribute('name'), 'select all posts nothing');

        $this->assertSame('rows[]', $this->dom($this->table(':row-selection="true" row-selection-name="rows" :pagination="false"'))->query('//tr[@data-part="row"]//input')->item(0)->getAttribute('name'));
    }

    public function test_selection_refills_from_old_input_and_the_given_keys(): void
    {
        $this->visit('/p');
        $store = $this->app['session.store'];
        $store->flashInput(['selected' => ['r2']]);
        request()->setLaravelSession($store);
        $boxes = $this->dom($this->table(':row-selection="true" :pagination="false"'))->query('//tr[@data-part="row"]//input[@type="checkbox"]');
        $this->assertFalse($boxes->item(0)->hasAttribute('checked'));
        $this->assertTrue($boxes->item(1)->hasAttribute('checked'));

        $store->flush();
        $this->visit('/p');
        $dom = $this->dom($this->table(':row-selection="[\'selectedRowKeys\' => [\'r1\', \'r3\']]" :pagination="false"'));
        $boxes = $dom->query('//tr[@data-part="row"]//input[@type="checkbox"]');
        $this->assertTrue($boxes->item(0)->hasAttribute('checked'));
        $this->assertFalse($boxes->item(1)->hasAttribute('checked'));
        $this->assertSame('mixed', $dom->query('//th[@data-part="selection"]//input')->item(0)->getAttribute('aria-checked'));
        $this->assertSame('true', $dom->query('//tr[@data-part="row"]')->item(0)->getAttribute('aria-selected'));
    }

    public function test_column_children_render_as_header_groups(): void
    {
        $columns = [
            ['title' => 'Name', 'dataIndex' => 'name', 'key' => 'name'],
            ['title' => 'Stats', 'key' => 'stats', 'children' => [
                ['title' => 'Members', 'dataIndex' => 'members', 'key' => 'members'],
                ['title' => 'Id', 'dataIndex' => 'id', 'key' => 'id'],
            ]],
        ];
        $dom = $this->dom($this->table(':pagination="false"', ['columns' => $columns]));
        $this->assertSame(2, $dom->query('//thead/tr')->length);
        $group = $dom->query('//th[@data-part="th-group"]')->item(0);
        $this->assertSame('2', $group->getAttribute('colspan'));
        $this->assertSame('colgroup', $group->getAttribute('scope'));
        $this->assertSame('2', $dom->query('//thead/tr[1]/th[@data-part="th"]')->item(0)->getAttribute('rowspan'), 'a leaf spans the rows below it');
        $this->assertSame(['Members', 'Id'], $this->texts($this->table(':pagination="false"', ['columns' => $columns]), '//thead/tr[2]/th'));
        $this->assertSame(3, $dom->query('//tr[@data-part="row"][1]/td')->length);
    }

    public function test_empty_data_shows_the_empty_state(): void
    {
        $html = $this->table('', ['rows' => []]);
        $dom = $this->dom($html);
        $this->assertSame(0, $dom->query('//tr[@data-part="row"]')->length);
        $cell = $dom->query('//tr[@data-part="empty-row"]/td[@data-part="empty"]')->item(0);
        $this->assertInstanceOf(DOMElement::class, $cell);
        $this->assertSame('2', $cell->getAttribute('colspan'));
        $this->assertSame(1, $dom->query('//td[@data-part="empty"]//*[contains(@class,"i-empty")]')->length);
        $this->assertSame(0, $dom->query('//nav')->length, 'no pagination with no data');

        $custom = $this->dom($this->table('empty-text="Nothing here"', ['rows' => []]));
        $this->assertStringContainsString('Nothing here', $custom->query('//td[@data-part="empty"]')->item(0)->textContent);
    }

    public function test_pagination_slices_the_page_from_the_request(): void
    {
        $this->visit('/p?page=2');
        $html = $this->table(':pagination="[\'pageSize\' => 2]"', ['rows' => $this->rows(5)]);
        $this->assertSame(['Parish 3 300', 'Parish 4 400'], $this->texts($html, '//tr[@data-part="row"]'));
        $dom = $this->dom($html);
        $this->assertSame('2', trim($dom->query('//nav//*[@aria-current="page"]')->item(0)->textContent));
        $this->assertSame(3, $dom->query('//nav//*[@data-part="item"]')->length);

        // A page past the end shows the last page.
        $this->visit('/p?page=9');
        $this->assertSame(['Parish 5 500'], $this->texts($this->table(':pagination="[\'pageSize\' => 2]"', ['rows' => $this->rows(5)]), '//tr[@data-part="row"]'));

        // A server page: the records are the page, the total is given.
        $this->visit('/p?page=2');
        $server = $this->table(':pagination="[\'pageSize\' => 2, \'total\' => 5]"', ['rows' => array_slice($this->rows(5), 2, 2)]);
        $this->assertSame(['Parish 3 300', 'Parish 4 400'], $this->texts($server, '//tr[@data-part="row"]'));

        // No pagination: every row.
        $this->assertCount(5, $this->texts($this->table(':pagination="false"', ['rows' => $this->rows(5)]), '//tr[@data-part="row"]'));
        // Left out: ten a page.
        $this->visit('/p');
        $this->assertCount(10, $this->texts($this->table('', ['rows' => $this->rows(12)]), '//tr[@data-part="row"]'));
    }

    public function test_a_cell_closure_sees_record_and_index_for_each_row(): void
    {
        $html = $this->table(':pagination="false" :cells="[\'name\' => fn ($record, $index) => $index.\':\'.$record[\'name\']]"');
        $this->assertSame(['0:Parish 1', '1:Parish 2', '2:Parish 3'], $this->texts($html, '//tr[@data-part="row"]/td[1]'));
        // Output is escaped unless the closure returns Htmlable.
        $html = $this->table(':pagination="false" :cells="[\'name\' => fn ($record) => \'<b>x</b>\', \'members\' => fn ($record) => new \Illuminate\Support\HtmlString(\'<i>y</i>\')]"');
        $dom = $this->dom($html);
        $this->assertSame(0, $dom->query('//tr[@data-part="row"]/td[1]//b')->length);
        $this->assertSame(3, $dom->query('//tr[@data-part="row"]/td[2]//i')->length);
    }

    public function test_a_cell_is_written_in_blade_with_the_row_the_value_and_the_variables_of_the_page(): void
    {
        $html = $this->render(<<<'BLADE'
            <x-ispa::table :columns="$columns" :data-source="$rows" row-key="id" :cells="['state' => fn () => 'not used']">
                @ispaCell('state')
                    <x-ispa::badge :id="'state-'.$record['id']">{{ $value }}</x-ispa::badge>
                    @if ($index === 1) <em>{{ $label }}</em> @endif
                @endIspaCell
                @ispaCell('user.name')
                    <a href="/users/{{ $record['id'] }}">{{ $value }}</a>
                @endIspaCell
            </x-ispa::table>
            BLADE, [
            'columns' => [['key' => 'state', 'dataIndex' => 'state'], ['dataIndex' => ['user', 'name']], ['key' => 'plain', 'dataIndex' => 'state']],
            'rows' => [['id' => 7, 'state' => '<script>alert(1)</script>', 'user' => ['name' => '"><img src=x onerror=alert(1)>']], ['id' => 8, 'state' => 'Open', 'user' => ['name' => 'An']]],
            'label' => 'from the page',
        ]);
        $dom = $this->dom($html);
        $this->assertSame('<script>alert(1)</script>', trim($dom->query('//*[@id="state-7"]')->item(0)->textContent));
        $this->assertSame('Open', trim($dom->query('//*[@id="state-8"]')->item(0)->textContent));
        $this->assertSame('"><img src=x onerror=alert(1)>', $dom->query('//a[@href="/users/7"]')->item(0)->textContent);
        $this->assertSame(0, $dom->query('//script | //img')->length);
        $this->assertSame(1, $dom->query('//em[text()="from the page"]')->length);
        $this->assertStringNotContainsString('not used', $html);
    }

    public function test_a_cell_can_hold_a_table_with_cells_of_its_own_and_a_closure_can_return_a_view(): void
    {
        view()->addNamespace('laravel', __DIR__.'/Laravel/views');
        $html = $this->render(<<<'BLADE'
            <x-ispa::table id="outer" :columns="[['key' => 'a'], ['key' => 'b', 'dataIndex' => 'name']]" :data-source="$rows" row-key="id" :cells="['b' => fn ($record) => view('laravel::name', ['name' => $record['name']])]">
                @ispaCell('a')
                    <x-ispa::table :columns="[['key' => 'a', 'dataIndex' => 'n']]" :data-source="$record['lines']" row-key="n" :pagination="false">
                        @ispaCell('a')<i>{{ $value }}</i>@endIspaCell
                    </x-ispa::table>
                    <b>{{ $record['name'] }}</b>
                @endIspaCell
            </x-ispa::table>
            BLADE, ['rows' => [['id' => 1, 'name' => '<u>One</u>', 'lines' => [['n' => 11], ['n' => 12]]], ['id' => 2, 'name' => 'Two', 'lines' => [['n' => 21]]]]]);
        $dom = $this->dom($html);
        $texts = fn (string $path) => array_map(fn ($node) => $node->textContent, iterator_to_array($dom->query($path)));
        $this->assertSame(['11', '12', '21'], $texts('//i'));
        $this->assertSame(['<u>One</u>', 'Two'], $texts('//b'));
        $this->assertSame(['<u>One</u>', 'Two'], $texts('//strong'));
    }

    public function test_a_cell_outside_the_tag_of_a_table_says_so(): void
    {
        $cell = "@ispaCell('a') x @endIspaCell";
        foreach ([$cell, "<x-ispa::badge>{$cell}</x-ispa::badge>", "<x-ispa::table :columns=\"[['key' => 'a']]\"><x-ispa::badge>{$cell}</x-ispa::badge></x-ispa::table>", "<x-dynamic-component component=\"ispa::table\">{$cell}</x-dynamic-component>"] as $blade) {
            try {
                $this->render($blade);
                $this->fail('No error: '.$blade);
            } catch (\Throwable $error) {
                $this->assertStringContainsString("@ispaCell('a')", $error->getMessage());
            }
        }
    }

    public function test_an_error_in_a_cell_leaves_no_output_open(): void
    {
        $level = ob_get_level();
        try {
            $this->render("<x-ispa::table :columns=\"[['key' => 'a']]\" :data-source=\"[['key' => 1]]\">@ispaCell('a')<x-ispa::badge>{{ \$record['none']->x() }}</x-ispa::badge>@endIspaCell</x-ispa::table>");
            $this->fail('No error');
        } catch (\Throwable $error) {
            $this->assertNotInstanceOf(\PHPUnit\Framework\AssertionFailedError::class, $error);
        }
        $this->assertSame($level, ob_get_level());
    }

    public function test_alignment_footprint_and_header_row_classes_follow_the_vue_twin(): void
    {
        $dom = $this->dom($this->table(':pagination="false" size="middle"'));
        $this->assertStringContainsString('px-2 py-3', $dom->query('//tr[@data-part="row"]/td')->item(0)->getAttribute('class'));
        $this->assertStringContainsString('text-end', $dom->query('//tr[@data-part="row"]/td')->item(1)->getAttribute('class'));
        $this->assertStringContainsString('p-2', $this->dom($this->table(':pagination="false" size="small"'))->query('//tr[@data-part="row"]/td')->item(0)->getAttribute('class'));
        $this->assertSame(0, $this->dom($this->table(':pagination="false" :show-header="false"'))->query('//thead')->length);
    }

    public function test_two_instances_have_distinct_ids(): void
    {
        $html = $this->render('<x-ispa::table :columns="$c" :data-source="$r" row-key="id" /><x-ispa::table :columns="$c" :data-source="$r" row-key="id" />', ['c' => $this->columns(), 'r' => $this->rows()]);
        $ids = array_map(fn (DOMElement $el) => $el->getAttribute('id'), iterator_to_array($this->dom($html)->query('//*[contains(@class,"i-table")]')));
        $this->assertCount(2, $ids);
        $this->assertNotSame($ids[0], $ids[1]);
        $this->assertNotSame('', $ids[0]);
    }

    public function test_tree_rows_indent_and_the_server_renders_the_expanded_state(): void
    {
        $rows = [
            ['id' => 'a', 'name' => 'Deanery', 'members' => 1, 'children' => [['id' => 'a1', 'name' => 'Parish A1', 'members' => 2, 'children' => [['id' => 'a1x', 'name' => 'Chapel', 'members' => 1]]]]],
            ['id' => 'b', 'name' => 'Other', 'members' => 3],
        ];
        $dom = $this->dom($this->table(':pagination="false" :default-expanded-row-keys="[\'a\']"', ['rows' => $rows]));
        $tr = fn (string $key) => $dom->query('//tr[@data-row-key="'.$key.'"]')->item(0);
        $this->assertFalse($tr('a')->hasAttribute('hidden'));
        $this->assertFalse($tr('a1')->hasAttribute('hidden'), 'a child of an expanded row shows');
        $this->assertTrue($tr('a1x')->hasAttribute('hidden'), 'a child of a collapsed row is hidden');
        $this->assertSame('1', $tr('a1')->getAttribute('data-level'));
        $this->assertSame('a', $tr('a1')->getAttribute('data-parent'));
        $this->assertSame('true', $dom->query('//tr[@data-row-key="a"]//button[@data-part="tree-expand"]')->item(0)->getAttribute('aria-expanded'));
        $this->assertSame('false', $dom->query('//tr[@data-row-key="a1"]//button[@data-part="tree-expand"]')->item(0)->getAttribute('aria-expanded'));
        $this->assertSame(0, $dom->query('//tr[@data-row-key="b"]//button')->length);
        $this->assertStringContainsString('w-[15px]', $tr('a1')->getElementsByTagName('span')->item(0)->getAttribute('class'));

        $all = $this->dom($this->table(':pagination="false" default-expand-all-rows', ['rows' => $rows]));
        $this->assertSame(0, $all->query('//tr[@hidden]')->length);
    }

    public function test_expanded_row_render_adds_an_expand_column(): void
    {
        $html = $this->table(':pagination="false" :expanded-row-render="fn ($record, $index) => \'Detail \'.$record[\'name\']" :expanded-row-keys="[\'r2\']"');
        $dom = $this->dom($html);
        $this->assertSame(3, $dom->query('//button[@data-part="expand"]')->length);
        $buttons = $dom->query('//button[@data-part="expand"]');
        $this->assertSame('false', $buttons->item(0)->getAttribute('aria-expanded'));
        $this->assertSame('true', $buttons->item(1)->getAttribute('aria-expanded'));
        $panel = $dom->query('//tr[@data-part="expanded-row"]')->item(1);
        $this->assertFalse($panel->hasAttribute('hidden'));
        $this->assertTrue($dom->query('//tr[@data-part="expanded-row"]')->item(0)->hasAttribute('hidden'));
        $this->assertStringContainsString('Detail Parish 2', $panel->textContent);
        $this->assertSame($panel->getAttribute('id'), $buttons->item(1)->getAttribute('aria-controls'));
    }

    public function test_loading_has_skeleton_rows_for_the_expressive_look_and_the_spinner_otherwise(): void
    {
        $dom = $this->dom($this->table(':pagination="false" loading'));
        $this->assertSame(10, $dom->query('//tr[@data-part="skeleton-row"]')->length, 'ten rows, as the Vue table');
        $this->assertStringContainsString('expressive:table-row', $dom->query('//tr[@data-part="skeleton-row"]')->item(0)->getAttribute('class'));
        $this->assertSame(1, $dom->query('//*[@data-part="overlay"]')->length);
        $this->assertSame(0, $this->dom($this->table(':pagination="false"'))->query('//tr[@data-part="skeleton-row"]')->length);
    }

    public function test_expressive_row_tint_fades_like_the_vue_table(): void
    {
        $row = $this->dom($this->table(':row-selection="true" :pagination="false"'))->query('//tr[@data-part="row"]')->item(0)->getAttribute('class');
        // Hover tint fades in 100ms; the selected tint in 150ms (`duration-fast`), as i-table.
        $this->assertStringContainsString('expressive:[&>td]:duration-100', $row);
        $this->assertStringContainsString('expressive:has-[[data-part=row-select]:checked]:[&>td]:duration-fast', $row);
    }

    public function test_scroll_x_and_fixed_columns(): void
    {
        $columns = [['title' => 'Name', 'dataIndex' => 'name', 'key' => 'name', 'width' => 180, 'fixed' => 'left'], ['title' => 'Members', 'dataIndex' => 'members', 'key' => 'members', 'width' => 120]];
        $dom = $this->dom($this->table(':pagination="false" :scroll="[\'x\' => 720]"', ['columns' => $columns]));
        $this->assertStringContainsString('overflow-x-auto', $dom->query('//*[@data-part="scroll"]')->item(0)->getAttribute('class'));
        $this->assertStringContainsString('width:720px', str_replace(' ', '', $dom->query('//table')->item(0)->getAttribute('style')));
        $this->assertStringContainsString('table-layout:fixed', str_replace(' ', '', $dom->query('//table')->item(0)->getAttribute('style')));
        $this->assertStringContainsString('left:0px', str_replace(' ', '', $dom->query('//tr[@data-part="row"]/td')->item(0)->getAttribute('style')));
        $this->assertStringContainsString('width:180px', str_replace(' ', '', $dom->query('//col')->item(0)->getAttribute('style')));
    }

    public function test_a_focused_control_is_scrolled_clear_of_the_fixed_columns(): void
    {
        $columns = [['title' => 'Name', 'dataIndex' => 'name', 'key' => 'name', 'width' => 180, 'fixed' => 'left'], ['title' => 'Members', 'dataIndex' => 'members', 'key' => 'members'], ['title' => 'Do', 'key' => 'do', 'width' => '90px', 'fixed' => 'right']];
        $style = fn (string $attributes, array $columns) => str_replace(' ', '', $this->dom($this->table(':pagination="false" '.$attributes, ['columns' => $columns]))->query('//*[@data-part="scroll"]')->item(0)->getAttribute('style'));
        $this->assertSame('--i-table-fixed-left:212px;--i-table-fixed-right:90px', $style(':row-selection="true" :scroll="[\'x\' => 720]"', $columns));
        $this->assertSame('max-height:200px;overflow-y:auto;--i-table-fixed-right:90px', $style(':scroll="[\'x\' => 720, \'y\' => 200]"', array_slice($columns, 1)));
        $this->assertSame('', $style(':scroll="[\'x\' => 720]"', [$columns[1]]));
    }

    public function test_children_can_be_a_collection_and_records_without_a_key_get_their_own(): void
    {
        $rows = array_map(fn ($i) => ['name' => "n$i", 'children' => collect($i === 10 ? [['name' => 'kid']] : [])], range(0, 11));
        $this->visit('/members?page=2');
        $dom = $this->dom($this->table('', ['rows' => $rows]));
        $keys = array_map(fn ($tr) => $tr->getAttribute('data-row-key'), iterator_to_array($dom->query('//tr[@data-part="row"]')));
        $this->assertSame(['10', '10-0', '11'], $keys);
    }

    public function test_the_size_select_wins_over_the_page_size(): void
    {
        $rows = array_map(fn ($i) => ['uuid' => "k$i", 'name' => "n$i"], range(1, 60));
        $count = fn (string $url, string $pagination) => $this->visitCount($url, $pagination, $rows);
        $this->assertSame(50, $count('/m?per_page=50', "['pageSize' => 20, 'showSizeChanger' => true]"));
        $this->assertSame(20, $count('/m', "['pageSize' => 20, 'showSizeChanger' => true]"));
        // A size the select does not offer, or a table without the select, keeps `pageSize`.
        $this->assertSame(20, $count('/m?per_page=5000', "['pageSize' => 20, 'showSizeChanger' => true]"));
        $this->assertSame(20, $count('/m?per_page=50', "['pageSize' => 20]"));
    }

    private function visitCount(string $url, string $pagination, array $rows): int
    {
        $this->visit($url);

        return $this->dom($this->table(':pagination="'.$pagination.'"', ['rows' => $rows]))->query('//tr[@data-part="row"]')->length;
    }

    public function test_the_sort_link_name_is_escaped_once(): void
    {
        $dom = $this->dom($this->table('', ['columns' => [['title' => 'Q&A', 'dataIndex' => 'name', 'key' => 'name', 'sorter' => true]]]));
        $label = $dom->query('//a[@data-part="sorters"]')->item(0)->getAttribute('aria-label');
        $this->assertStringContainsString('Q&A', $label);
        $this->assertStringNotContainsString('&amp;', $label);
    }

    public function test_a_length_aware_paginator_gives_the_rows_and_the_pagination(): void
    {
        $this->visit('/parishes?q=red&p=2');
        $rows = new LengthAwarePaginator($this->rows(2), 7, 2, 2, ['pageName' => 'p']);
        $html = $this->table('', ['rows' => $rows]);
        $this->assertSame(['Parish 1 100', 'Parish 2 200'], $this->texts($html, '//tbody/tr'));
        $this->assertSame(['1', '2', '3', '4'], $this->texts($html, '//nav//*[@data-part="item"]'));
        $this->assertSame(['2'], $this->texts($html, '//nav//*[@aria-current="page"]'));
        $this->assertStringContainsString('q=red&amp;p=3', $html, 'the links use the page name of the paginator');

        // The size the server cut is the truth: a query it did not read changes nothing.
        $this->visit('/parishes?per_page=50');
        $html = $this->table(':pagination="[\'showSizeChanger\' => true]"', ['rows' => new LengthAwarePaginator($this->rows(2), 60, 2, 1)]);
        $this->assertStringContainsString('2 / page', $html);
    }

    public function test_an_explicit_pagination_wins_over_the_paginator(): void
    {
        $rows = new LengthAwarePaginator($this->rows(2), 40, 2, 1);
        $this->assertSame(0, $this->dom($this->table(':pagination="false"', ['rows' => $rows]))->query('//nav')->length);
        $html = $this->table(':pagination="[\'total\' => 6, \'current\' => 3]"', ['rows' => $rows]);
        $this->assertSame(['3'], $this->texts($html, '//nav//*[@aria-current="page"]'));
        $this->assertCount(2, $this->texts($html, '//tbody/tr'));
    }

    public function test_a_paginator_without_a_total_gives_the_rows_and_draws_no_page_numbers(): void
    {
        $this->visit('/parishes?page=2');
        $simple = new Paginator($this->rows(3), 2, 2);
        $cursor = new CursorPaginator($this->rows(3), 2);
        foreach ([$simple, $cursor] as $rows) {
            $html = $this->table('', ['rows' => $rows]);
            $this->assertSame(['Parish 1 100', 'Parish 2 200'], $this->texts($html, '//tbody/tr'));
            $this->assertSame(0, $this->dom($html)->query('//nav')->length);
        }
        // With a total the page writes, the numbers come back, on the page of the paginator.
        $html = $this->table(':pagination="[\'total\' => 6]"', ['rows' => $simple]);
        $this->assertSame(['2'], $this->texts($html, '//nav//*[@aria-current="page"]'));
    }

    public function test_stack_and_fold_draw_every_cell_once_with_labels_and_roles(): void
    {
        $columns = [
            ['title' => 'Name', 'dataIndex' => 'name'],
            ['title' => 'Members & guests', 'dataIndex' => 'members', 'fold' => 'lg', 'width' => 90],
            ['title' => 'Note', 'dataIndex' => 'note', 'fold' => 'md'],
            ['title' => 'Actions', 'key' => 'actions', 'label' => false],
        ];
        $html = $this->table('stack caption="Parishes"', ['columns' => $columns]);
        $row = '//tr[@data-row-key="r1"]';
        $this->assertSame(['', 'Members & guests', 'Note', ''], array_map(fn (DOMElement $td) => $td->getAttribute('data-label'), iterator_to_array($this->dom($html)->query($row.'/td'))));
        $this->assertCount(1, $this->texts($html, '//table[@role="table"]/caption[.="Parishes"]'));
        $this->assertCount(4, $this->texts($html, '//th[@role="columnheader"]'));
        // An empty value leaves an empty cell, which a stacked record hides.
        $this->assertSame(0, $this->dom($html)->query($row.'/td[3]')->item(0)->childNodes->length);
        $this->assertStringContainsString('--ispa-table-lg:minmax(min-content, auto) minmax(min-content, auto)', $html);
    }

    public function test_without_stack_and_fold_the_table_has_none_of_it(): void
    {
        $this->assertDoesNotMatchRegularExpression('/role="(table|cell|row)"|data-label|table-stacked|table-fold|\[(--ispa|container)/', $this->table());
    }

    public function test_the_utilities_of_a_fitted_table_are_those_of_the_core(): void
    {
        $core = file_get_contents(__DIR__.'/../../core/src/recipes/table-fit.ts');
        $sets = array_filter((new \ReflectionClass(\IspaTech\Element\Blade\TableFit::class))->getConstants(), fn ($value) => $value !== ['md', 'lg', 'xl']);
        $ours = [];
        array_walk_recursive($sets, function (string $classes) use (&$ours): void {
            $ours[] = $classes;
        });
        preg_match_all("/(?::|=) '([^']+)'/", $core, $found);
        $this->assertEqualsCanonicalizing($found[1], $ours);
    }
}
