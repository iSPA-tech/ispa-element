<?php

namespace IspaTech\Element\Blade\Tests;

use DOMElement;
use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Component\Yaml\Yaml;

class ComponentsTest extends TestCase
{
    /**
     * Contract props a Blade component does not take, with the reason.
     *
     * @var array<string, array<string, string>>
     */
    private const SKIPPED_PROPS = [
        'list' => [
            'dataSource' => 'Blade lists loop over their records with @foreach and write one list-item for each, so there is no data prop.',
        ],
        'spin' => [
            'indicator' => 'A node prop in Vue; Blade takes the same thing as the `indicator` slot.',
        ],
        'stat-tile' => [
            'spark' => 'The small chart needs the chart component, which has no Blade adapter yet.',
            'sparkSlot' => 'Colour slot of the small chart; see spark.',
        ],
    ];

    public static function components(): array
    {
        return array_combine(self::COMPONENTS, array_map(fn (string $id) => [$id], self::COMPONENTS));
    }

    #[DataProvider('components')]
    public function test_renders_final_state_without_alpine(string $id): void
    {
        $html = $this->render($this->sample($id));
        $root = $this->root($html);

        // Nothing waits for JavaScript to become visible.
        $this->assertStringNotContainsString('x-cloak', $html);
        $this->assertFalse($root->hasAttribute('hidden'), 'the root is hidden');
        $this->assertStringNotContainsString('display:', (string) $root->getAttribute('style'));
        $this->assertDoesNotMatchRegularExpression('/\{\{|\}\}/', $html, 'an Alpine or Blade expression was left in the text');
    }

    public function test_final_state_holds_the_real_values(): void
    {
        $xpath = fn (string $id, string $attributes = '') => $this->dom($this->render($this->sample($id, $attributes)));
        $text = fn (\DOMXPath $dom, string $query) => trim((string) $dom->query($query)->item(0)?->textContent);

        // Alert: the message, the title and the right live role are in the markup.
        $alert = $xpath('alert');
        $this->assertSame('alert', $this->root($this->render($this->sample('alert')))->getAttribute('role'));
        $this->assertSame('Check the form', $text($alert, '//*[@data-part="title"]'));
        $this->assertSame('Two fields are empty.', $text($alert, '//*[@data-part="message"]'));
        $this->assertSame('Dismiss', $alert->query('//button')->item(0)->getAttribute('aria-label'));

        // Count: the formatted number, as plain text.
        $this->assertSame('1,234.5', $text($xpath('count'), '//*[@data-part="value"]'));
        $this->assertSame('—', $text($this->dom($this->render('<x-ispa::count />')), '//*[@data-part="value"]'));

        // Odometer: one column per digit already at its digit, and the final text for assistive technology.
        $odometer = $this->dom($this->render('<x-ispa::count :value="1290" mode="odometer" />'));
        $columns = $odometer->query('//*[@data-part="digit-column"]/span');
        $this->assertSame(['--d: 1', '--d: 2', '--d: 9', '--d: 0'], array_map(fn (DOMElement $c) => $c->getAttribute('style'), iterator_to_array($columns)));
        $this->assertSame('1,290', $text($odometer, '//*[@data-part="final-text"]'));
        $this->assertSame('true', $odometer->query('//*[@data-part="value"]')->item(0)->getAttribute('aria-hidden'));

        // Segmented: the chosen option is checked and is the one tab stop.
        $radios = iterator_to_array($xpath('segmented')->query('//*[@role="radio"]'));
        $this->assertSame(['false:-1', 'true:0', 'false:-1'], array_map(fn (DOMElement $r) => $r->getAttribute('aria-checked').':'.$r->getAttribute('tabindex'), $radios));
        $this->assertSame('true', $radios[2]->getAttribute('aria-disabled'));

        // Segmented footprint: 36px md and 28px sm, the track padding plus the option height (as i-segmented).
        foreach (['md' => ['p-1', 'inset-y-1', 'h-7'], 'sm' => ['p-0.5', 'inset-y-0.5', 'h-6']] as $size => [$track, $inset, $height]) {
            $dom = $xpath('segmented', 'size="'.$size.'"');
            $this->assertContains($track, explode(' ', $dom->query('//*[@role="radiogroup"]')->item(0)->getAttribute('class')));
            $this->assertContains($inset, explode(' ', $dom->query('//*[@data-part="indicator"]')->item(0)->getAttribute('class')));
            $this->assertContains($height, explode(' ', $dom->query('//*[@role="radio"]')->item(0)->getAttribute('class')));
        }

        // Switch: on, with the "on" classes and text.
        $switch = $xpath('switch');
        $this->assertSame('true', $switch->query('//*[@role="switch"]')->item(0)->getAttribute('aria-checked'));
        $this->assertStringContainsString('bg-success', $switch->query('//*[@data-part="track"]')->item(0)->getAttribute('class'));
        $this->assertStringContainsString('translate-x-5', $switch->query('//*[@data-part="knob"]')->item(0)->getAttribute('class'));
        $this->assertSame('On', $text($switch, '//label'));
        $off = $this->dom($this->render('<x-ispa::switch text-on="On" text-off="Off" />'));
        $this->assertSame('false', $off->query('//*[@role="switch"]')->item(0)->getAttribute('aria-checked'));
        $this->assertStringContainsString('bg-border-strong', $off->query('//*[@data-part="track"]')->item(0)->getAttribute('class'));
        $this->assertStringNotContainsString('translate-x-5', $off->query('//*[@data-part="knob"]')->item(0)->getAttribute('class'));
        $this->assertSame('Off', $text($off, '//label'));

        // Stat tile: value, and the change derived from the previous period.
        $tile = $xpath('stat-tile');
        $this->assertSame('12,480', $text($tile, '//*[@data-testid="stat-tile-value"]'));
        $this->assertSame('+20%', $text($tile, '//*[@data-testid="stat-tile-delta"]'));

        // Skeleton, empty state, badge.
        $this->assertSame('Loading', $text($xpath('skeleton'), '//*[@data-part="label"]'));
        $this->assertSame('Loaded', $this->render('<x-ispa::skeleton :loading="false">Loaded</x-ispa::skeleton>'));
        $this->assertSame('Nothing here yet', $text($xpath('empty'), '//*[@data-part="title"]'));
        $this->assertSame('Remove', $xpath('badge')->query('//button')->item(0)->getAttribute('aria-label'));

        // Pricing toggle: the chosen plan is checked, prices are final, and only the chosen plan's features show.
        $pricing = $xpath('pricing-toggle');
        $checked = array_map(fn (DOMElement $input) => $input->hasAttribute('checked'), iterator_to_array($pricing->query('//input[@type="radio"]')));
        $this->assertSame([false, true], $checked);
        $prices = array_map(fn (DOMElement $el) => $el->textContent, iterator_to_array($pricing->query('//*[@data-part="final-text"]')));
        $this->assertSame(['₫199,000', '₫399,000'], $prices);
        $lists = array_map(fn (DOMElement $ul) => $ul->getAttribute('style'), iterator_to_array($pricing->query('//*[@data-part="features"]/ul')));
        $this->assertSame(['display: none', ''], $lists);
        $this->assertSame('display: none', $pricing->query('//*[@data-part="per-year"]')->item(0)->getAttribute('style'));
        $this->assertSame('Recommended', $text($pricing, '//em'));
        $this->assertSame('Start', $text($pricing, '//*[@data-part="action"]'));
        $yearly = $this->dom($this->render('<x-ispa::pricing-toggle cycle="yearly" :plans="[[\'name\' => \'Pro\', \'monthly\' => 399000, \'yearly\' => 333000]]" />'));
        $this->assertSame('₫333,000', $text($yearly, '//*[@data-part="final-text"]'));
        $this->assertSame('₫3,996,000 per year', $text($yearly, '//*[@data-part="per-year"]'));
        $this->assertSame('', $yearly->query('//*[@data-part="per-year"]')->item(0)->getAttribute('style'));

        // A hidden alert is not rendered at all.
        $this->assertSame('', $this->render('<x-ispa::alert :model-value="false">Gone</x-ispa::alert>'));

        // Alert and empty keep the Ant Design footprint: 40px (message) or 88px (title) alert, 100px image area, no outer margin.
        $plain = $this->root($this->render('<x-ispa::alert>Saved.</x-ispa::alert>'))->getAttribute('class');
        $this->assertStringContainsString('py-[9px] px-[13px]', $plain);
        $this->assertStringNotContainsString('mb-2', $plain);
        $this->assertStringNotContainsString('p-4', $plain);
        $rich = $this->root($this->render('<x-ispa::alert title="Heads up">Body</x-ispa::alert>'))->getAttribute('class');
        $this->assertStringContainsString('py-[17px] px-[25px]', $rich);
        $empty = $this->render('<x-ispa::empty title="None" />');
        $this->assertStringContainsString('h-[100px]', $empty);
        $this->assertStringNotContainsString('py-8', $empty);
    }

    #[DataProvider('components')]
    public function test_merges_attributes_onto_root(string $id): void
    {
        $root = $this->root($this->render($this->sample($id, 'class="mt-8 extra" data-test="yes" wire:model.live="form.field" x-on:change="saved = true" id="mine"')));

        $classes = explode(' ', $root->getAttribute('class'));
        $this->assertContains('mt-8', $classes);
        $this->assertContains('extra', $classes);
        // The component's own classes are still there (the count root has none, as in the Vue component).
        $this->assertGreaterThan($id === 'count' ? 1 : 2, count($classes));
        $this->assertSame('yes', $root->getAttribute('data-test'));
        $this->assertSame('form.field', $root->getAttribute('wire:model.live'));
        $this->assertSame('saved = true', $root->getAttribute('x-on:change'));
        $this->assertSame('mine', $root->getAttribute('id'));
    }

    public function test_static_parts_hold_real_values(): void
    {
        $text = fn (\DOMXPath $dom, string $query) => trim((string) $dom->query($query)->item(0)?->textContent);

        // Steps: the current step is marked, finished steps say so, and the earlier steps are done.
        $steps = $this->dom($this->render($this->sample('steps')));
        $this->assertSame(['finish', 'process', 'wait'], array_map(fn (DOMElement $li) => $li->getAttribute('data-status'), iterator_to_array($steps->query('//li'))));
        $this->assertSame(1, $steps->query('//li[@aria-current="step"]')->length);
        $this->assertSame('Review', $text($steps, '//li[@aria-current="step"]//*[@data-part="title"]'));
        $this->assertSame('Completed', $text($steps, '//li[1]//*[@class="sr-only"]'));
        $failed = $this->dom($this->render('<x-ispa::steps :current="1" status="error" :items="[[\'title\' => \'A\'], [\'title\' => \'B\']]" />'));
        $this->assertSame('step', $failed->query('//li[2]')->item(0)->getAttribute('aria-current'));
        $this->assertSame('Error', $text($failed, '//li[2]//*[@class="sr-only"]'));

        // Progress: a progressbar with its value, a name, and a ring that follows the percentage.
        $bar = $this->root($this->render($this->sample('progress')));
        $this->assertSame('progressbar', $bar->getAttribute('role'));
        $this->assertSame('40', $bar->getAttribute('aria-valuenow'));
        $this->assertSame('Upload', $bar->getAttribute('aria-label'));
        $unnamed = $this->root($this->render('<x-ispa::progress :percent="250" />'));
        $this->assertSame('Progress', $unnamed->getAttribute('aria-label'));
        $this->assertSame('100', $unnamed->getAttribute('aria-valuenow'));
        $this->assertStringContainsString('bg-success', $this->render('<x-ispa::progress :percent="100" />'));
        $this->assertStringContainsString('bg-danger', $this->render('<x-ispa::progress :percent="30" status="exception" />'));
        $ring = $this->render('<x-ispa::progress type="circle" :percent="25" />');
        $this->assertStringContainsString('stroke-dashoffset: '.(2 * M_PI * 46 * 0.75), $ring);

        // Avatar: initials from `alt`, an image when there is a source, a picture icon when there is nothing.
        $this->assertSame('MV', $text($this->dom($this->render($this->sample('avatar'))), '//*[@data-part="fallback"]'));
        $image = $this->dom($this->render('<x-ispa::avatar src="/a.png" alt="Minh Vuong" />'));
        $this->assertSame('/a.png', $image->query('//img')->item(0)->getAttribute('src'));
        $this->assertTrue($image->query('//*[@data-part="fallback"]')->item(0)->hasAttribute('hidden'));
        $this->assertSame(1, $this->dom($this->render('<x-ispa::avatar />'))->query('//svg')->length);
        $this->assertSame('X', $text($this->dom($this->render('<x-ispa::avatar alt="Minh">X</x-ispa::avatar>')), '//*[@data-part="fallback"]'));
        $this->assertStringContainsString('--avatar-size: 48px', $this->render('<x-ispa::avatar :size="48" />'));

        // Timeline is an ordered list, descriptions a definition list.
        $this->assertSame(2, $this->dom($this->render($this->sample('timeline')))->query('//ol/li')->length);
        $descriptions = $this->dom($this->render($this->sample('descriptions')));
        $this->assertSame(1, $descriptions->query('//dl')->length);
        $this->assertSame(['Name', 'City'], array_map(fn (DOMElement $dt) => trim($dt->textContent), iterator_to_array($descriptions->query('//dt'))));
        $this->assertSame('Hue', $text($descriptions, '(//dd)[2]'));

        // Statistic: the number formatted for the language, with its suffix.
        $stat = $this->dom($this->render($this->sample('statistic')));
        $this->assertSame('1,234.5', $text($stat, '//*[@data-part="value"]//*[@data-part="value"]'));
        $this->assertSame('VND', $text($stat, '//*[@data-part="suffix"]'));
        $this->assertSame('1,234.50', $text($this->dom($this->render('<x-ispa::statistic :value="1234.5" :precision="2" />')), '//*[@data-part="value"]'));
        $this->assertSame('n/a', $text($this->dom($this->render('<x-ispa::statistic value="n/a" />')), '//*[@data-part="value"]'));

        // Badge count: overflow, zero, dot and status.
        $this->assertSame('99+', $text($this->dom($this->render('<x-ispa::badge-count :count="120" />')), '//*[@data-part="count"]'));
        $this->assertSame(0, $this->dom($this->render('<x-ispa::badge-count :count="0" />'))->query('//*[@data-part="count"]')->length);
        $this->assertSame('0', $text($this->dom($this->render('<x-ispa::badge-count :count="0" show-zero />')), '//*[@data-part="count"]'));
        $this->assertSame(1, $this->dom($this->render('<x-ispa::badge-count dot />'))->query('//*[@data-part="dot"]')->length);
        $this->assertSame('Online', $text($this->dom($this->render('<x-ispa::badge-count status="success" text="Online" />')), '//*[@data-part="text"]'));

        // Tag: the close button has a name, a custom colour picks a readable text colour.
        $this->assertSame('Close', $this->dom($this->render($this->sample('tag')))->query('//button')->item(0)->getAttribute('aria-label'));
        $this->assertStringContainsString('color: #ffffff', $this->render('<x-ispa::tag color="#1e3a8a">Dark</x-ispa::tag>'));
        $this->assertStringContainsString('color: #000000', $this->render('<x-ispa::tag color="#ffd700">Gold</x-ispa::tag>'));

        // Card: the bar shows for a title or an extra, the loading card is busy, and the other cards have no bar.
        $this->assertSame(1, $this->dom($this->render($this->sample('card')))->query('//*[@data-part="head"]')->length);
        $this->assertSame(0, $this->dom($this->render('<x-ispa::card>Body</x-ispa::card>'))->query('//*[@data-part="head"]')->length);
        $this->assertSame('true', $this->root($this->render('<x-ispa::card loading>Body</x-ispa::card>'))->getAttribute('aria-busy'));
        $slotTitle = $this->dom($this->render('<x-ispa::card><x-slot:title><h2>Section</h2></x-slot:title> Body</x-ispa::card>'));
        $this->assertSame('Section', $text($slotTitle, '//*[@data-part="title"]/h2'));

        // List: lines between records, and the empty text when there are none.
        $this->assertStringContainsString('data-split="true"', $this->render($this->sample('list')));
        $this->assertStringNotContainsString('data-split', $this->render('<x-ispa::list :split="false"><x-ispa::list-item>One</x-ispa::list-item></x-ispa::list>'));
        $this->assertSame('No data', $text($this->dom($this->render('<x-ispa::list />')), '//*[@data-part="empty"]'));
        $this->assertSame('Nobody yet', $text($this->dom($this->render('<x-ispa::list><x-slot:empty>Nobody yet</x-slot:empty></x-ispa::list>')), '//*[@data-part="empty"]'));

        // Result, spin, divider, icon.
        $this->assertSame('Saved', $text($this->dom($this->render($this->sample('result'))), '//h2'));
        $this->assertStringContainsString('text-danger', $this->render('<x-ispa::result status="500" />'));
        $spin = $this->dom($this->render($this->sample('spin')));
        $this->assertTrue($spin->query('//*[@data-part="content"]')->item(0)->hasAttribute('inert'));
        $this->assertSame('Loading', $text($spin, '//*[@data-part="tip"]'));
        $this->assertSame('Loading', $text($this->dom($this->render('<x-ispa::spin />')), '//*[@role="status"]'));
        $idle = $this->dom($this->render('<x-ispa::spin :spinning="false">Content</x-ispa::spin>'));
        $this->assertFalse($idle->query('//*[@data-part="content"]')->item(0)->hasAttribute('inert'));
        $this->assertSame(0, $idle->query('//*[@role="status"]')->length);
        $this->assertSame('separator', $this->root($this->render('<x-ispa::divider />'))->getAttribute('role'));
        $this->assertSame('vertical', $this->root($this->render('<x-ispa::divider type="vertical" />'))->getAttribute('aria-orientation'));
        $this->assertStringContainsString('<path d="M21,7L9,19', $this->render('<x-ispa::icon icon="check" />'));
        $this->assertStringContainsString('width="16px"', $this->render('<x-ispa::icon icon="check" :size="16" />'));
        $this->assertStringContainsString('d="M1 1h2"', $this->render('<x-ispa::icon path="M1 1h2" />'));

        // Attention strip: zero rows are left out, danger first, a flag reads "!", and nothing renders for no rows.
        $attention = $this->dom($this->render($this->sample('attention-strip')));
        $this->assertSame(['!', '3'], array_map(fn (DOMElement $el) => trim($el->textContent), iterator_to_array($attention->query('//*[@data-testid="attention-count"]'))));
        $this->assertSame('Payment failed', $text($attention, '//*[@role="listitem"][1]//div[contains(@class, "font-medium")]'));
        $this->assertSame('/billing', $attention->query('//a')->item(0)->getAttribute('href'));
        $this->assertSame('Handle', $text($attention, '//a'));
        $this->assertSame('', $this->render('<x-ispa::attention-strip :items="[]" />'));
        $this->assertSame(1, $this->dom($this->render('<x-ispa::attention-strip :max="1" :items="[[\'key\' => \'a\', \'route\' => \'/a\', \'count\' => 1], [\'key\' => \'b\', \'route\' => \'/b\', \'count\' => 2]]" />'))->query('//*[@role="listitem"]')->length);
    }

    public function test_descriptions_lays_out_rows_like_the_vue_list(): void
    {
        $items = '<x-ispa::descriptions-item label="A">1</x-ispa::descriptions-item><x-ispa::descriptions-item label="B">2</x-ispa::descriptions-item><x-ispa::descriptions-item label="C">3</x-ispa::descriptions-item><x-ispa::descriptions-item label="D" :span="2">4</x-ispa::descriptions-item><x-ispa::descriptions-item label="E">5</x-ispa::descriptions-item>';

        // A number draws the table: three columns, the fourth item takes two, the last one fills its row.
        $plain = $this->dom($this->render("<x-ispa::descriptions :column=\"3\">{$items}</x-ispa::descriptions>"));
        $this->assertSame(2, $plain->query('//table//tr')->length);
        $this->assertSame(['1', '1', '1', '2', '1'], array_map(fn (DOMElement $td) => $td->getAttribute('colspan'), iterator_to_array($plain->query('//td'))));

        // Bordered: a label cell and a content cell of colspan span*2-1, and the last item fills the row.
        $bordered = $this->dom($this->render("<x-ispa::descriptions bordered :column=\"2\"><x-ispa::descriptions-item label=\"A\">1</x-ispa::descriptions-item><x-ispa::descriptions-item label=\"B\">2</x-ispa::descriptions-item><x-ispa::descriptions-item label=\"C\">3</x-ispa::descriptions-item></x-ispa::descriptions>"));
        $this->assertSame(['A', 'B', 'C'], array_map(fn (DOMElement $th) => trim($th->textContent), iterator_to_array($bordered->query('//th[@scope="row"]'))));
        $this->assertSame(['1', '1', '3'], array_map(fn (DOMElement $td) => $td->getAttribute('colspan'), iterator_to_array($bordered->query('//td'))));

        // A span larger than the room left fills what is left.
        $clip = $this->dom($this->render('<x-ispa::descriptions :column="2"><x-ispa::descriptions-item label="A">1</x-ispa::descriptions-item><x-ispa::descriptions-item label="B" :span="3">2</x-ispa::descriptions-item></x-ispa::descriptions>'));
        $this->assertSame(['1', '1'], array_map(fn (DOMElement $td) => $td->getAttribute('colspan'), iterator_to_array($clip->query('//td'))));

        // A map draws the grid: every item carries a column span for each screen, and the last item of a row fills it.
        $grid = $this->dom($this->render("<x-ispa::descriptions :column=\"['xs' => 1, 'sm' => 2, 'lg' => 3]\">{$items}</x-ispa::descriptions>"));
        $this->assertSame(1, $grid->query('//dl')->length);
        $classes = array_map(fn (DOMElement $div) => $div->getAttribute('class'), iterator_to_array($grid->query('//dl/div')));
        $this->assertCount(5, $classes);
        // sm (2 columns): A B | C D(2 > 1 left, fills) | E (last, fills the row of 2).
        $this->assertStringContainsString('sm:col-span-1', $classes[0]);
        $this->assertStringContainsString('sm:col-span-1', $classes[3]);
        $this->assertStringContainsString('sm:col-span-2', $classes[4]);
        // lg (3 columns): A B C | D(2) E(1).
        $this->assertStringContainsString('lg:col-span-2', $classes[3]);
        $this->assertStringContainsString('lg:col-span-1', $classes[4]);
        $this->assertStringContainsString('col-span-1', $classes[4]);
    }

    public function test_two_instances_have_distinct_ids(): void
    {
        foreach (self::COMPONENTS as $id) {
            $html = $this->render($this->sample($id)."\n".$this->sample($id));
            $dom = $this->dom($html);
            $ids = array_map(fn (DOMElement $el) => $el->getAttribute('id'), iterator_to_array($dom->query('//*[@id]')));
            $this->assertSame($ids, array_values(array_unique($ids)), "{$id}: two instances share an id");

            // Everything an attribute points at exists, once.
            foreach (['aria-labelledby', 'aria-controls', 'aria-describedby', 'for'] as $attribute) {
                foreach ($dom->query("//*[@{$attribute}]") as $el) {
                    foreach (explode(' ', $el->getAttribute($attribute)) as $target) {
                        $this->assertContains($target, $ids, "{$id}: {$attribute}=\"{$target}\" points at nothing");
                    }
                }
            }
        }
    }

    public function test_switch_sends_aria_attributes_to_the_control(): void
    {
        $dom = $this->dom($this->render('<x-ispa::switch aria-label="Dark mode" data-test="yes" />'));
        $this->assertSame('Dark mode', $dom->query('//*[@role="switch"]')->item(0)->getAttribute('aria-label'));
        $this->assertFalse($dom->query('//body/*')->item(0)->hasAttribute('aria-label'));
        $this->assertSame('yes', $dom->query('//body/*')->item(0)->getAttribute('data-test'));
    }

    #[DataProvider('components')]
    public function test_accepts_every_contract_prop(string $id): void
    {
        $contract = $this->contract($id);
        $declared = $this->declaredProps($id);

        foreach ($contract['api']['props'] ?? [] as $name => $spec) {
            if (isset(self::SKIPPED_PROPS[$id][$name])) {
                $this->assertArrayNotHasKey($name, $declared, "{$id}: {$name} is in the skip map but the component declares it");

                continue;
            }
            $this->assertArrayHasKey($name, $declared, "{$id}: contract prop {$name} is not declared in @props");
            if (array_key_exists('default', $spec)) {
                // YAML reads `{}` and `[]` as empty arrays, and so does PHP.
                $this->assertEquals($spec['default'], $declared[$name], "{$id}: default of {$name}");
            }
            if (isset($spec['deprecated_alias'])) {
                $this->assertArrayHasKey($spec['deprecated_alias'], $declared, "{$id}: alias {$spec['deprecated_alias']}");
            }

            // The component renders with the prop set, and the prop does not leak into the markup as an attribute.
            $value = $this->sampleValue($id, $name, $spec);
            $kebab = strtolower(preg_replace('/(?<!^)[A-Z]/', '-$0', $name));
            $html = $this->render("<x-ispa::{$id} :{$kebab}=\"\$value\">Text</x-ispa::{$id}>", ['value' => $value]);
            if (is_string($value) && str_starts_with($value, 'zz-')) {
                $this->assertStringNotContainsString(" {$kebab}=\"{$value}\"", str_replace(['title="zz-', 'aria-label="zz-', 'href="zz-', 'src="zz-'], 'ok="zz-', $html), "{$id}: {$name} leaked as an attribute");
            }
        }
        $this->addToAssertionCount(1);
    }

    public function test_escapes_slot_and_prop_text(): void
    {
        $attack = '<script>alert(1)</script>"\'><img src=x onerror=alert(2)>';
        $options = [['label' => $attack, 'value' => $attack], ['label' => 'B', 'value' => 'b']];

        $cases = [
            '<x-ispa::alert :title="$t" dismissible>{{ $t }}</x-ispa::alert>',
            '<x-ispa::badge :variant="$t" :size="$t">{{ $t }}</x-ispa::badge>',
            '<x-ispa::button :title="$t" :aria-label="$t" :href="$t" :variant="$t" :native-type="$t">{{ $t }}</x-ispa::button>',
            '<x-ispa::box>{{ $t }}</x-ispa::box>',
            '<x-ispa::empty :title="$t" :description="$t" :icon="$t" />',
            '<x-ispa::count :value="12" :placeholder="$t" :duration="$t" :format="[\'style\' => $t]" />',
            '<x-ispa::count :placeholder="$t" />',
            '<x-ispa::stat-tile :label="$t" :value="$t" :suffix="$t" :badge="$t" :description="$t" :to="$t" :currency="$t" />',
            '<x-ispa::segmented :options="$options" :model-value="$t" :aria-label="$t" :size="$t" />',
            '<x-ispa::pricing-toggle :plans="[[\'name\' => $t, \'hint\' => $t, \'monthly\' => 1, \'yearly\' => 1, \'features\' => [$t]]]" :yearly-note="$t" :name="$t" :currency="$t" :cycle="$t" />',
            '<x-ispa::card :title="$t" :extra="$t" :size="$t">{{ $t }}</x-ispa::card>',
            '<x-ispa::tag :color="$t">{{ $t }}</x-ispa::tag>',
            '<x-ispa::badge-count :count="$t" :text="$t" :status="$t" :number-style="[\'color\' => $t]" />',
            '<x-ispa::icon :icon="$t" :path="$t" :size="$t" />',
            '<x-ispa::progress :percent="$t" :type="$t" :status="$t" :stroke-color="$t" />',
            '<x-ispa::result :status="$t" :title="$t" :sub-title="$t" />',
            '<x-ispa::statistic :title="$t" :value="$t" :prefix="$t" :suffix="$t" :value-style="[\'color\' => $t]" />',
            '<x-ispa::spin :tip="$t" :size="$t">{{ $t }}</x-ispa::spin>',
            '<x-ispa::timeline-item :color="$t">{{ $t }}</x-ispa::timeline-item>',
            '<x-ispa::list-item-meta :title="$t" :description="$t" />',
            '<x-ispa::descriptions-item :label="$t">{{ $t }}</x-ispa::descriptions-item>',
            '<x-ispa::steps :items="[[\'title\' => $t, \'subTitle\' => $t, \'description\' => $t, \'status\' => $t]]" :size="$t" :status="$t" />',
            '<x-ispa::attention-strip :items="[[\'key\' => $t, \'route\' => $t, \'count\' => 2, \'label\' => $t, \'description\' => $t, \'action\' => $t, \'tone\' => $t]]" />',
            '<x-ispa::switch :model-value="$t" :value-on="$t" :value-off="$t" :text-on="$t" :text-off="$t" :title="$t" :desc="$t" :icon-on="$t" :icon-off="$t" :color-on="$t" />',
        ];
        foreach ($cases as $blade) {
            $html = $this->render($blade, ['t' => $attack, 'options' => $options]);
            $this->assertStringNotContainsString('<script', $html, $blade);
            $this->assertStringNotContainsString('<img', $html, $blade);
            // No attribute is closed early: the parsed markup has no element or handler the attack tried to add.
            $dom = $this->dom($html);
            $this->assertSame(0, $dom->query('//script | //img | //*[@onerror]')->length, $blade);
        }

        // An avatar draws one real picture; the attack stays in its attributes as text.
        $avatar = $this->dom($this->render('<x-ispa::avatar :src="$t" :alt="$t" :size="$t" :shape="$t" />', ['t' => $attack]));
        $this->assertSame(1, $avatar->query('//img')->length);
        $this->assertSame(0, $avatar->query('//script | //*[@onerror]')->length);
        $this->assertSame($attack, $avatar->query('//img')->item(0)->getAttribute('src'));

        // The text arrives intact where it is shown.
        $dom = $this->dom($this->render('<x-ispa::alert :title="$t">{{ $t }}</x-ispa::alert>', ['t' => $attack]));
        $this->assertSame($attack, trim($dom->query('//*[@data-part="title"]')->item(0)->textContent));
        $this->assertSame($attack, trim($dom->query('//*[@data-part="message"]')->item(0)->textContent));

        // A slot is markup the page author wrote, so it is passed through as it is.
        $this->assertStringContainsString('<strong>now</strong>', $this->render('<x-ispa::box>Do it <strong>now</strong></x-ispa::box>'));
    }

    public function test_strings_follow_the_application_language(): void
    {
        $this->app->setLocale('vi');
        $dom = fn (string $id) => $this->dom($this->render($this->sample($id)));

        $this->assertSame('Đóng', $dom('alert')->query('//button')->item(0)->getAttribute('aria-label'));
        $this->assertSame('Gỡ thẻ', $dom('badge')->query('//button')->item(0)->getAttribute('aria-label'));
        $this->assertSame('Chưa có dữ liệu', trim($dom('empty')->query('//*[@data-part="title"]')->item(0)->textContent));
        $this->assertSame('Đang tải…', trim($dom('skeleton')->query('//*[@data-part="label"]')->item(0)->textContent));
        $this->assertStringContainsString('Đóng thông báo', $this->render($this->sample('toast')));
        // Numbers follow the language too.
        $this->assertSame('1.234,5', trim($dom('count')->query('//*[@data-part="value"]')->item(0)->textContent));
    }

    public function test_button_renders_a_link_or_a_button(): void
    {
        $button = $this->root($this->render('<x-ispa::button native-type="submit" disabled>Save</x-ispa::button>'));
        $this->assertSame('button', $button->tagName);
        $this->assertSame('submit', $button->getAttribute('type'));
        $this->assertTrue($button->hasAttribute('disabled'));
        $this->assertSame('true', $button->getAttribute('aria-disabled'));

        foreach (['<x-ispa::button href="/posts">Posts</x-ispa::button>', '<x-ispa::button as="a" href="/posts">Posts</x-ispa::button>', '<x-ispa::button to="/posts">Posts</x-ispa::button>'] as $blade) {
            $link = $this->root($this->render($blade));
            $this->assertSame('a', $link->tagName, $blade);
            $this->assertSame('/posts', $link->getAttribute('href'), $blade);
            $this->assertFalse($link->hasAttribute('type'), $blade);
        }

        $loading = $this->root($this->render('<x-ispa::button href="/posts" loading>Posts</x-ispa::button>'));
        $this->assertSame('true', $loading->getAttribute('aria-busy'));
        $this->assertSame('-1', $loading->getAttribute('tabindex'));
        $this->assertStringContainsString('animate-spin', $loading->firstElementChild->getAttribute('class'));
    }

    /** Front matter of `packages/contracts/components/<id>.md`. */
    private function contract(string $id): array
    {
        $source = file_get_contents(__DIR__."/../../contracts/components/{$id}.md");
        $this->assertSame(1, preg_match('/\A---\n(.*?)\n---\n/s', $source, $match), "{$id}: no front matter");

        return Yaml::parse($match[1]);
    }

    /**
     * The `@props([...])` array of the component view, evaluated.
     *
     * @return array<string, mixed>
     */
    private function declaredProps(string $id): array
    {
        $source = file_get_contents(__DIR__."/../resources/views/components/{$id}.blade.php");
        if (! preg_match('/@props\((\[.*?\])\)\n/s', $source, $match)) {
            return [];
        }

        return eval("return {$match[1]};");
    }

    private function sampleValue(string $id, string $name, array $spec): mixed
    {
        if ($id === 'pricing-toggle' && $name === 'plans') {
            return [['name' => 'A', 'monthly' => 10, 'yearly' => 8, 'features' => ['One']]];
        }
        if ($id === 'segmented' && $name === 'options') {
            return [['label' => 'A', 'value' => 'a'], ['label' => 'B', 'value' => 'b']];
        }
        $type = trim(explode('|', (string) $spec['type'])[0]);

        return match ($type) {
            'boolean' => true,
            'number' => 3,
            'object' => ['maximumFractionDigits' => 1],
            'array' => [1, 2, 3],
            default => $spec['values'][1] ?? 'zz-sample',
        };
    }
}
