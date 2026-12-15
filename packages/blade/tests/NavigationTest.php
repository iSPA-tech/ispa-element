<?php

namespace IspaTech\Element\Blade\Tests;

class NavigationTest extends TestCase
{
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
}
