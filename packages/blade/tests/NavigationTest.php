<?php

namespace IspaTech\Element\Blade\Tests;

class NavigationTest extends TestCase
{
    public function test_lists_take_a_collection_and_drop_unsafe_addresses(): void
    {
        $items = collect([(object) ['label' => 'Group'], ['label' => 'Bad', 'href' => "java\tscript:alert(1)"], ['label' => 'Shop', 'href' => 'https://shop.example.com/x'], ['label' => 'Page']]);
        $html = $this->render('<x-ispa::breadcrumb :items="$items" json-ld base-url="https://example.com" />', ['items' => $items]);
        $dom = $this->dom($html);
        $this->assertSame(4, $dom->query('//li')->length);
        $this->assertSame('Page', $dom->query('//*[@aria-current="page"]')->item(0)->textContent);
        $this->assertSame(1, $dom->query('//*[@aria-current="page"]')->length);
        $this->assertSame(1, $dom->query('//a')->length);
        $this->assertStringContainsString('"item":"https://shop.example.com/x"', $html);

        $float = $this->render('<x-ispa::float-button :items="$items" />', ['items' => $items]);
        $this->assertStringNotContainsString('script:alert', $float);
        $this->assertSame(1, $this->dom($float)->query('//a')->length);
        $this->assertStringContainsString('>Vi<', $this->render('<x-ispa::language-switch :items="$i" />', ['i' => collect([['code' => 'vi', 'label' => 'Vi', 'href' => '/vi']])]));
        $this->assertSame(1, $this->dom($this->render('<x-ispa::avatar-group :items="$i" />', ['i' => collect([['name' => 'An']])]))->query('//*[@role="img"]')->length);
        $this->assertSame(2, $this->dom($this->render('<x-ispa::toc :items="$i" />', ['i' => collect([['id' => 'a', 'label' => 'A'], ['id' => 'b', 'label' => 'B']])]))->query('//a')->length);
    }

    public function test_tag_colour_from_data_carries_no_other_css(): void
    {
        foreach (['rgb(0,0,0);position:fixed;inset:0', 'rgba(0,0,0,0.05)', 'tomato'] as $color) {
            $this->assertFalse($this->root($this->render('<x-ispa::tag :color="$c">A</x-ispa::tag>', ['c' => $color]))->hasAttribute('style'), $color);
        }
        $this->assertStringContainsString('background-color: rgb(30, 58, 138)', $this->render('<x-ispa::tag color="rgb(30, 58, 138)">A</x-ispa::tag>'));
    }

    public function test_small_markup_rules(): void
    {
        $this->assertFalse($this->root($this->render('<x-ispa::divider>Or</x-ispa::divider>'))->hasAttribute('role'));
        $this->assertSame('separator', $this->root($this->render('<x-ispa::divider />'))->getAttribute('role'));
        $this->assertStringContainsString('font-family: &quot;Inter&quot;, serif', $this->render('<x-ispa::badge-count :count="3" :number-style="$s" />', ['s' => ['font-family' => '"Inter", serif']]));
        $this->assertStringContainsString('bg-green-500', $this->render('<x-ispa::button variant="solid-green">A</x-ispa::button>'));
        $checked = $this->dom($this->render('<x-ispa::segmented model-value="2" :options="[[\'label\' => \'One\', \'value\' => 1], [\'label\' => \'Two\', \'value\' => 2]]" />'))->query('//*[@aria-checked="true"]');
        $this->assertSame('Two', $checked->item(0)->textContent);
    }
    private const TRAIL = "[['label' => 'Home', 'href' => '/'], ['label' => 'Đào tạo', 'href' => '/dao-tao'], ['label' => 'Intro']]";

    public function test_breadcrumb_marks_the_last_item_as_the_current_page(): void
    {
        $dom = $this->dom($this->render('<x-ispa::breadcrumb :items="'.self::TRAIL.'" />'));

        $this->assertSame('Breadcrumb', $dom->query('//nav')->item(0)->getAttribute('aria-label'));
        $this->assertSame(3, $dom->query('//ol/li')->length);
        $this->assertSame(['/', '/dao-tao'], array_map(fn ($a) => $a->getAttribute('href'), iterator_to_array($dom->query('//li/a'))));
        $this->assertSame('Đào tạo', trim($dom->query('//li/a')->item(1)->textContent));
        $this->assertSame('Intro', trim($dom->query('//li/span[@aria-current="page"]')->item(0)->textContent));
        $this->assertSame(0, $dom->query('//li[3]/a')->length);
    }

    public function test_breadcrumb_separator_and_label(): void
    {
        $dom = $this->dom($this->render('<x-ispa::breadcrumb separator="slash" label="Đường dẫn" :items="'.self::TRAIL.'" />'));

        $this->assertSame('Đường dẫn', $dom->query('//nav')->item(0)->getAttribute('aria-label'));
        $separators = $dom->query('//*[@data-part="separator"]');
        $this->assertSame(2, $separators->length);
        $this->assertSame('true', $separators->item(0)->getAttribute('aria-hidden'));
        $this->assertSame('/', trim($separators->item(0)->textContent));
        $this->assertSame(0, $dom->query('//*[@data-part="separator"]/svg')->length);
        $this->assertStringContainsString('flex-wrap', $dom->query('//ol')->item(0)->getAttribute('class'));
    }

    public function test_breadcrumb_json_ld_is_optional_and_escaped(): void
    {
        $this->assertStringNotContainsString('<script', $this->render('<x-ispa::breadcrumb :items="'.self::TRAIL.'" />'));

        $html = $this->render('<x-ispa::breadcrumb json-ld base-url="https://example.com" :items="'.self::TRAIL.'" />');
        $dom = $this->dom($html);
        $data = json_decode($dom->query('//script[@type="application/ld+json"]')->item(0)->textContent, true);
        $this->assertSame('BreadcrumbList', $data['@type']);
        $this->assertSame([1, 2, 3], array_column($data['itemListElement'], 'position'));
        $this->assertSame('https://example.com/dao-tao', $data['itemListElement'][1]['item']);
        $this->assertSame('Đào tạo', $data['itemListElement'][1]['name']);
        $this->assertArrayNotHasKey('item', $data['itemListElement'][2]);

        $attack = $this->render('<x-ispa::breadcrumb json-ld :items="$items" />', ['items' => [['label' => '</script><b>"x"', 'href' => '/a']]]);
        $this->assertSame(1, substr_count($attack, '</script>'), 'a label closed the script element');
        $this->assertSame('</script><b>"x"', json_decode($this->dom($attack)->query('//script')->item(0)->textContent, true)['itemListElement'][0]['name']);
    }

    public function test_data_components_with_edge_values(): void
    {
        $bar = $this->dom($this->render('<x-ispa::progress :percent="0" />'))->query('//*[@role="progressbar"]')->item(0);
        $this->assertSame(['0', '0', '100'], [$bar->getAttribute('aria-valuenow'), $bar->getAttribute('aria-valuemin'), $bar->getAttribute('aria-valuemax')]);

        $plans = collect([['id' => 1, 'name' => 'Pro', 'price' => '29.50', 'ctaLabel' => 'Buy', 'ctaHref' => 'javascript:alert(1)'], ['id' => 2, 'name' => 'Max', 'price' => 30]]);
        $dom = $this->dom($this->render('<x-ispa::plan-compare :plans="$plans" :features="[[\'id\' => 7, \'label\' => \'Projects\']]" :values="[7 => [1 => 10, 2 => 2.5]]" />', compact('plans')));
        $texts = fn (string $path) => array_map(fn ($node) => trim($node->textContent), iterator_to_array($dom->query($path)));
        $this->assertSame(['$29.50', '$30'], $texts('//*[@data-part="price"]'));
        $this->assertSame(['10', '2.5'], $texts('//tr[@data-part="row"]/td'));
        $this->assertSame(0, $dom->query('//thead//a')->length);

        $this->assertStringNotContainsString('javascript:', $this->render('<x-ispa::stat-tile label="x" to="javascript:alert(1)" />'));
        $this->assertStringNotContainsString('javascript:', $this->render('<x-ispa::attention-strip :items="[[\'key\' => \'a\', \'route\' => \'javascript:alert(1)\', \'count\' => 1]]" />'));
    }
}
