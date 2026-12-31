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
        'skeleton' => [
            'silent' => 'Hides the loading announcement of one skeleton among many. Vue only for now (design review of December 2026); the Blade port follows once the shared behaviour is settled.',
        ],
        'count' => [
            'compact' => 'Shortens a large number and shows the full one on focus. Vue only for now (design review of December 2026); the Blade port follows once the shared behaviour is settled.',
        ],
        'badge-count' => [
            'label' => 'Names the count for a screen reader. Vue only for now (design review of December 2026); the Blade port follows once the shared behaviour is settled.',
        ],
        'timeline-item' => [
            'label' => 'Names the state that the dot colour shows. Vue only for now (design review of December 2026); the Blade port follows once the shared behaviour is settled.',
            'icon' => 'Draws an icon in the dot for a state. Vue only for now (design review of December 2026); the Blade port follows once the shared behaviour is settled.',
        ],
        'statistic' => [
            'compact' => 'Shortens a large number and shows the full one on focus. Vue only for now (design review of December 2026); the Blade port follows once the shared behaviour is settled.',
        ],
        'list' => [
            'dataSource' => 'Blade lists loop over their records with @foreach and write one list-item for each, so there is no data prop.',
            'loading' => 'Shows skeleton rows while the records load. Vue only for now (design review of December 2026); the Blade port follows once the shared behaviour is settled.',
        ],
        'result' => [
            'headingLevel' => 'Sets the level of the title\'s heading. Vue only for now (contract of result); Blade always draws a level 2.',
        ],
        'input-number' => [
            'formatter' => 'A function in Vue; Blade cannot take a function prop.',
            'parser' => 'A function in Vue; Blade cannot take a function prop.',
        ],
        'auto-complete' => ['optionsFor' => 'For suggestions that a server sends while the person types; Blade has its suggestions in the markup.'],
        'select' => [
            'fieldNames' => 'Maps option keys for a client-side options array; the Blade options prop has the label/value shape.',
            'filterOption' => 'A function in Vue; Blade cannot take a function prop.',
            'optionsFor' => 'For options that a server sends while the person types; Blade has its options in the markup.',
            'labelInValue' => 'Changes the shape of a client-side value; the form posts plain values.',
            'maxTagCount' => 'Truncates the tag list while the user selects; not ported to the Blade combobox.',
        ],
        'form' => [
            'model' => 'Needs the client-side validator; the server validates.',
            'rules' => 'Needs the client-side validator; the server validates.',
            'validateTrigger' => 'Needs the client-side validator; the server validates.',
            'name' => 'Only prefixes control ids for the client-side validator.',
        ],
        'form-item' => [
            'rules' => 'Needs the client-side validator; the server validates.',
            'validateFirst' => 'Needs the client-side validator; the server validates.',
            'validateTrigger' => 'Needs the client-side validator; the server validates.',
        ],
        'modal' => [
            'modelValue' => 'Replaced by `open` and the ispa-dialog-open / ispa-dialog-close events; Blade has no v-model.',
            'destroyOnClose' => 'The server renders the markup once; there is nothing to destroy.',
            'bodyStyle' => 'Use classes on the body content instead of a style object.',
            'afterClose' => 'Replaced by the ispa-after-close event.',
        ],
        'drawer' => [
            'modelValue' => 'Replaced by `open` and the ispa-dialog-open / ispa-dialog-close events; Blade has no v-model.',
            'destroyOnClose' => 'The server renders the markup once; there is nothing to destroy.',
            'bodyStyle' => 'Use classes on the body content instead of a style object.',
            'headerStyle' => 'Use classes on the header content instead of a style object.',
            'maskStyle' => 'Use the backdrop classes instead of a style object.',
            'contentWrapperStyle' => 'Use classes instead of a style object.',
            'afterOpenChange' => 'Replaced by the ispa-after-close event and the dialog open event.',
        ],
        'table' => [
            'rowLabel' => 'Names a row for its selection checkbox. Vue only for now (design review of December 2026); the Blade port follows once the shared behaviour is settled.',
            'rowClassName' => 'A function in Vue; Blade cannot take a function prop.',
            'customRow' => 'A function in Vue; Blade cannot take a function prop.',
            'rowExpandable' => 'A function in Vue; Blade cannot take a function prop.',
            'locale' => 'Replaced by `empty-text` and the lang files.',
            'expandable' => 'Blade takes flat props (`expanded-row-keys`, `default-expand-all-rows`) and the `cells` prop instead.',
        ],
        'tree' => [
            'selectable' => 'Turns off selection for a tree that only opens and closes. Vue only for now (design review of December 2026); the Blade port follows once the shared behaviour is settled.',
            'loadData' => 'A function in Vue; Blade cannot take a function prop. Use `load-url` (GET, JSON children).',
        ],
        'upload' => [
            'beforeUpload' => 'A function in Vue; Blade cannot take a function prop.',
        ],
        'sortable-list' => [
            'modelValue' => 'Blade has no v-model: the rows are `sortable-list.item` children and the page reads the `ispa-sortable-list-change` event or the posted `name[]`.',
            'itemKey' => 'The items are child tags; their `value` is the key.',
            'itemLabel' => 'The items are child tags; their `label` is the text, and it cannot be a function in Blade.',
        ],
        'spin' => [
            'indicator' => 'A node prop in Vue; Blade takes the same thing as the `indicator` slot.',
        ],
        'stat-tile' => [
            'spark' => 'The small chart needs the chart component, which has no Blade adapter yet.',
            'sparkSlot' => 'Colour slot of the small chart; see spark.',
        ],
    ];

    /** Attributes a component needs before any single contract prop can be tried alone (image needs a size). */
    private const BASE_ATTRIBUTES = ['image' => 'ratio="16/9"', 'compare-slider' => 'ratio="16/9"', 'countdown' => 'to="2099-03-01T00:00:00+07:00"', 'editable-text' => 'label="Project name"', 'announcement-pill' => 'href="/releases"'];
    // Written hidden on purpose: the script shows them after reading storage, so a cached page stays cacheable.
    private const SERVER_HIDDEN = ['banner', 'action-bar'];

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
        if (! in_array($id, self::SERVER_HIDDEN, true)) {
            $this->assertFalse($root->hasAttribute('hidden'), 'the root is hidden');
        }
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

        // Alert and empty keep the old admin footprint: 40px (message) or 88px (title) alert, 100px image area, no outer margin.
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

    /** Components that send `class`, `style` and `x-*` to the root and every other attribute to the control inside, as the Vue twins do. */
    private const ATTRIBUTES_TO_CONTROL = ['input', 'textarea', 'input-number', 'checkbox', 'slider', 'select', 'select-option', 'select-opt-group', 'auto-complete', 'modal', 'drawer', 'date-picker', 'range-picker', 'time-picker', 'time-range-picker', 'cascader'];

    #[DataProvider('components')]
    public function test_merges_attributes_onto_root(string $id): void
    {
        $html = $this->render($this->sample($id, 'class="mt-8 extra" data-test="yes" wire:model.live="form.field" x-on:change="saved = true" id="mine"'));
        $root = $this->root($html);

        $classes = explode(' ', $root->getAttribute('class'));
        $this->assertContains('mt-8', $classes);
        $this->assertContains('extra', $classes);
        // The component's own classes are still there (the count root has none, as in the Vue component).
        $this->assertGreaterThan($id === 'count' ? 1 : 2, count($classes));

        if (in_array($id, self::ATTRIBUTES_TO_CONTROL, true)) {
            // The page's other attributes reach the control, not the wrapper.
            foreach (['data-test="yes"', 'wire:model.live="form.field"', 'id="mine"'] as $attribute) {
                $this->assertStringContainsString($attribute, $html, "{$id}: {$attribute} is nowhere in the markup");
            }

            return;
        }
        $this->assertSame('yes', $root->getAttribute('data-test'));
        $this->assertSame('form.field', $root->getAttribute('wire:model.live'));
        $this->assertSame('saved = true', $root->getAttribute('x-on:change'));
        $this->assertSame('mine', $root->getAttribute('id'));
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
            $base = self::BASE_ATTRIBUTES[$id] ?? '';
            // The prop under test replaces the base attribute of the same name.
            if (preg_match('/(^| )'.preg_quote($kebab, '/').'=/', $base)) {
                $base = '';
            }
            $html = $this->render("<x-ispa::{$id} {$base} :{$kebab}=\"\$value\">Text</x-ispa::{$id}>", ['value' => $value]);
            if (is_string($value) && str_starts_with($value, 'zz-')) {
                $this->assertStringNotContainsString(" {$kebab}=\"{$value}\"", str_replace(['title="zz-', 'aria-label="zz-', 'href="zz-', 'src="zz-', 'alt="zz-', 'srcset="zz-', 'sizes="zz-', 'type="zz-', 'placeholder="zz-', 'name="zz-', 'id="zz-', 'value="zz-', 'accept="zz-', 'action="zz-'], 'ok="zz-', $html), "{$id}: {$name} leaked as an attribute");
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

    public function test_toast_host_has_an_action_button_before_dismiss_that_only_shows_for_a_toast_with_an_action(): void
    {
        $dom = $this->dom($this->render($this->sample('toast')));
        $action = $dom->query('//template[@x-if="item.action"]');
        $this->assertSame(1, $action->length);
        // The template holds the button; the dismiss button follows it.
        $this->assertSame('act(item)', $dom->query('//template[@x-if="item.action"]//button')->item(0)->getAttribute('x-on:click'));
        $this->assertSame('item.action.label', $dom->query('//template[@x-if="item.action"]//button')->item(0)->getAttribute('x-text'));
        $this->assertSame('dismiss', $dom->query('//template[@x-if="item.action"]/following-sibling::button')->item(0)->getAttribute('data-part'));
    }

    public function test_progress_line_slides_its_fill_instead_of_animating_width(): void
    {
        $fill = fn (string $percent) => $this->dom($this->render('<x-ispa::progress :percent="'.$percent.'" />'))->query('//*[@data-part="bar"]')->item(0);
        $bar = $fill('42.4');
        $this->assertStringNotContainsString('width', $bar->getAttribute('style'));
        $this->assertSame('--gap: 57.6%', $bar->getAttribute('style'));
        foreach (['w-full', '-translate-x-(--gap)', 'rtl:translate-x-(--gap)', 'transition-[translate]', 'motion-reduce:transition-none'] as $class) {
            $this->assertContains($class, explode(' ', $bar->getAttribute('class')));
        }
        $this->assertStringNotContainsString('transition-[width]', $bar->getAttribute('class'));
        // The edges: nothing shows at 0%, the whole track at 100%.
        $this->assertSame('--gap: 100%', $fill('0')->getAttribute('style'));
        $this->assertSame('--gap: 100%', $fill('-5')->getAttribute('style'));
        $this->assertSame('--gap: 0%', $fill('100')->getAttribute('style'));
        $this->assertSame('--gap: 0%', $fill('180')->getAttribute('style'));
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
        // A loading one keeps the focus: only `disabled` takes it out of the tab order.
        $this->assertSame('true', $loading->getAttribute('aria-disabled'));
        $this->assertFalse($loading->hasAttribute('tabindex'));
        $this->assertSame('-1', $this->root($this->render('<x-ispa::button href="/posts" disabled>Posts</x-ispa::button>'))->getAttribute('tabindex'));
        $this->assertFalse($this->root($this->render('<x-ispa::button loading>Save</x-ispa::button>'))->hasAttribute('disabled'));
        $this->assertTrue($this->root($this->render('<x-ispa::button loading disabled>Save</x-ispa::button>'))->hasAttribute('disabled'));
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
        if ($id === 'countdown' && $name === 'to') {
            return '2099-03-01T00:00:00+07:00';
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

    public function test_card_spotlight_is_off_by_default_and_adds_only_expressive_classes_when_on(): void
    {
        $off = $this->render('<x-ispa::card title="Delivery">Ships in two days.</x-ispa::card>');
        $on = $this->render('<x-ispa::card title="Delivery" spotlight>Ships in two days.</x-ispa::card>');
        $this->assertSame(0, $this->dom($off)->query('//*[@data-part="spotlight"]')->length);
        $this->assertSame('', $this->root($off)->getAttribute('x-data'));

        $offClasses = explode(' ', $this->root($off)->getAttribute('class'));
        $onClasses = explode(' ', $this->root($on)->getAttribute('class'));
        $added = array_values(array_diff($onClasses, $offClasses));
        $this->assertSame([], array_diff($offClasses, $onClasses));
        foreach ($added as $class) {
            $this->assertTrue(str_starts_with($class, 'expressive:') || $class === 'group/card', $class);
        }
        foreach (['expressive:relative', 'expressive:isolate', 'expressive:overflow-hidden'] as $class) {
            $this->assertContains($class, $onClasses);
        }
        $this->assertSame('ispaSpotlight', $this->root($on)->getAttribute('x-data'));
    }

    public function test_card_spotlight_overlay_is_decorative_first_in_the_card_and_hidden_until_the_motion_switch(): void
    {
        $html = $this->render('<x-ispa::card title="Delivery" spotlight>Ships in two days.</x-ispa::card>');
        $dom = $this->dom($html);
        $overlay = $dom->query('//*[@data-part="spotlight"]')->item(0);
        $this->assertSame('true', $overlay->getAttribute('aria-hidden'));
        $this->assertSame('spotlight', $this->root($html)->firstElementChild->getAttribute('data-part'));
        foreach (['pointer-events-none', 'absolute', 'inset-0', '-z-10', 'hidden', 'expressive:pointer-fine:block', 'opacity-0', 'group-hover/card:opacity-100', 'transition-opacity', 'duration-200'] as $class) {
            $this->assertContains($class, explode(' ', $overlay->getAttribute('class')), $class);
        }
        $this->assertStringContainsString('var(--x', $dom->query('//*[@data-part="spotlight-glow"]')->item(0)->getAttribute('class'));
        $this->assertStringContainsString('var(--x', $dom->query('//*[@data-part="spotlight-ring"]')->item(0)->getAttribute('class'));
        $this->assertSame('', trim($overlay->textContent));
    }

    public function test_stat_tile_draws_the_currency_sign_on_the_side_the_locale_writes_it(): void
    {
        $value = fn (int $n, string $currency) => trim(str_replace("\u{A0}", ' ', $this->dom($this->render('<x-ispa::stat-tile :value="$n" format="currency" :currency="$currency" />', compact('n', 'currency')))->query('//*[@data-testid="stat-tile-value"]')->item(0)->textContent));
        app()->setLocale('en-US');
        $this->assertSame('$187,268', $value(187268, 'USD'));
        $this->assertSame('-$187,268', $value(-187268, 'USD'));
        $this->assertSame('$0', $value(0, 'USD'));
        app()->setLocale('vi');
        $this->assertSame('1.234₫', $value(1234, 'VND'));
    }

    public function test_a_circle_button_with_an_icon_alone_is_as_wide_as_it_is_high(): void
    {
        $icon = ':icon="new \\Illuminate\\Support\\HtmlString(\'<svg></svg>\')"';
        $classes = fn (string $blade) => explode(' ', $this->root($this->render($blade))->getAttribute('class'));
        foreach (['xs' => 'size-6', 'sm' => 'size-7', 'base' => 'size-8', 'md' => 'size-9', 'lg' => 'size-10'] as $size => $side) {
            foreach (['', 'loading'] as $state) {
                $drawn = $classes("<x-ispa::button shape=\"circle\" size=\"{$size}\" {$state} {$icon} aria-label=\"Settings\" />");
                $this->assertContains($side, $drawn);
                $this->assertSame([], preg_grep('/^p[xy]?-/', $drawn));
            }
        }
        $pills = [
            "<x-ispa::button shape=\"circle\" {$icon}>Settings</x-ispa::button>",
            "<x-ispa::button shape=\"circle\" {$icon}><x-slot:right>Settings</x-slot:right></x-ispa::button>",
            "<x-ispa::button shape=\"circle\" {$icon} block />",
            "<x-ispa::button {$icon} />",
        ];
        foreach ($pills as $blade) {
            $this->assertContains('px-3', $classes($blade), $blade);
        }
    }

    public function test_button_without_done_renders_as_before(): void
    {
        $html = $this->render('<x-ispa::button variant="primary" loading>Save</x-ispa::button>');
        $this->assertStringNotContainsString('icon-slot', $html);
        $this->assertStringNotContainsString('x-data', $html);
        $this->assertStringNotContainsString('data-state', $html);
        $this->assertStringNotContainsString('done-text', $html);
    }

    public function test_button_done_shows_the_check_the_success_tone_and_a_hidden_done_text(): void
    {
        $dom = $this->dom($this->render('<x-ispa::button variant="primary" :done="true">Save</x-ispa::button>'));
        $root = $dom->query('//body/*')->item(0);
        $this->assertSame('done', $root->getAttribute('data-state'));
        $this->assertStringContainsString('bg-success text-white', $root->getAttribute('class'));
        $this->assertStringNotContainsString('bg-primary', $root->getAttribute('class'));
        $this->assertFalse($dom->query('//*[@data-part="done-icon"]')->item(0)->hasAttribute('hidden'));
        $this->assertSame('true', $dom->query('//*[@data-part="done-icon"]')->item(0)->getAttribute('aria-hidden'));
        $this->assertStringContainsString('expressive:animate-icon-pop', $dom->query('//*[@data-part="done-icon"]')->item(0)->getAttribute('class'));
        $text = $dom->query('//*[@data-part="done-text"]')->item(0);
        $this->assertSame('Done', trim($text->textContent));
        $this->assertStringContainsString('sr-only', $text->getAttribute('class'));
        $this->assertFalse($text->hasAttribute('hidden'));
        $this->assertTrue($dom->query('//*[@data-part="icon"]')->item(0)->hasAttribute('hidden'), 'the page icon makes way for the check');

        // Each variant takes the tone of its own style; a disabled button keeps its look.
        $tone = fn (string $attributes) => $this->root($this->render('<x-ispa::button done '.$attributes.'>Save</x-ispa::button>'))->getAttribute('class');
        $this->assertStringContainsString('inset-ring-success', $tone('variant="default"'));
        $this->assertStringContainsString('text-success-ink', $tone('variant="ghost"'));
        $this->assertStringContainsString('bg-success-soft text-success-ink', $tone('variant="blue"'));
        $this->assertStringContainsString('bg-success text-white', $tone('variant="solid-cyan"'));
        $this->assertStringNotContainsString('bg-success', $tone('variant="primary" disabled'));
    }

    public function test_button_with_done_gives_the_icon_room_only_when_there_is_one_to_show(): void
    {
        $icon = ':icon="new \Illuminate\Support\HtmlString(\'<i data-own></i>\')"';
        $room = [
            // Nothing to show: as wide as the label. The script marks the button as done, and the slot grows from that.
            '<x-ispa::button :done="false">Save</x-ispa::button>' => 'w-0 -me-1.5 [[data-state=done]>&]:me-0 [[data-state=done]>&]:w-4',
            '<x-ispa::button :done-for="2000">Save</x-ispa::button>' => 'w-0 -me-1.5 [[data-state=done]>&]:me-0 [[data-state=done]>&]:w-4',
            '<x-ispa::button done>Save</x-ispa::button>' => 'w-0 -me-1.5 [[data-state=done]>&]:me-0 [[data-state=done]>&]:w-4',
            '<x-ispa::button :done="false" loading>Save</x-ispa::button>' => 'w-4',
            // An icon of the page keeps the room in every state, so the width never changes.
            "<x-ispa::button :done=\"false\" {$icon}>Save</x-ispa::button>" => 'size-4',
            "<x-ispa::button done {$icon}>Save</x-ispa::button>" => 'size-4',
        ];
        foreach ($room as $markup => $classes) {
            $dom = $this->dom($this->render($markup));
            $slot = $dom->query('//*[@data-part="icon-slot"]')->item(0);
            $this->assertNotNull($slot, $markup);
            $has = explode(' ', $slot->getAttribute('class'));
            $this->assertSame([], array_diff(explode(' ', $classes), $has), $markup);
            $this->assertSame($classes === 'size-4', in_array('size-4', $has, true), $markup);
            $this->assertSame(1, $dom->query('//*[@data-part="done-icon"]')->length, $markup);
        }
        $idle = $this->dom($this->render('<x-ispa::button :done="false">Save</x-ispa::button>'));
        $this->assertTrue($idle->query('//*[@data-part="done-icon"]')->item(0)->hasAttribute('hidden'));
        $this->assertNull($idle->query('//body/*')->item(0)->attributes->getNamedItem('data-state'));
        $this->assertTrue($idle->query('//*[@data-part="done-text"]')->item(0)->hasAttribute('hidden'));
        $loading = $this->dom($this->render('<x-ispa::button :done="false" loading>Save</x-ispa::button>'));
        $this->assertStringContainsString('animate-spin', $loading->query('//*[@data-part="icon-slot"]//span[contains(@class,"i-button__icon")]')->item(0)->getAttribute('class'));
        $own = $this->dom($this->render('<x-ispa::button :done="false" :icon="new \Illuminate\Support\HtmlString(\'<i data-own></i>\')">Save</x-ispa::button>'));
        $this->assertSame(1, $own->query('//*[@data-part="icon-slot"]//i[@data-own]')->length);
    }

    public function test_button_done_script_gets_both_looks_and_the_translated_string(): void
    {
        app()->setLocale('vi');
        $html = $this->render('<x-ispa::button variant="primary" :done-for="1500">Lưu</x-ispa::button>');
        $this->assertStringContainsString('ispaButtonDone(', $html);
        $this->assertStringContainsString('Đã xong', $html);
        $data = html_entity_decode($this->root($html)->getAttribute('x-data'));
        $this->assertStringContainsString("'doneFor':1500", $data);
        $this->assertStringContainsString('bg-success', $data);
        $this->assertStringContainsString('bg-primary', $data);
    }

    public function test_button_glow_is_off_by_default_and_adds_only_depth_classes_when_on(): void
    {
        $off = $this->render('<x-ispa::button variant="primary">Start free</x-ispa::button>');
        $on = $this->render('<x-ispa::button variant="primary" glow>Start free</x-ispa::button>');
        $this->assertSame(0, $this->dom($off)->query('//*[@data-part="glow"]')->length);
        $offClasses = explode(' ', $this->root($off)->getAttribute('class'));
        $onClasses = explode(' ', $this->root($on)->getAttribute('class'));
        $this->assertSame([], array_diff($offClasses, $onClasses));
        $this->assertSame(['depth:relative'], array_values(array_diff($onClasses, $offClasses)));
    }

    public function test_button_glow_layer_is_decorative_and_turns_only_under_the_motion_switch(): void
    {
        $html = $this->render('<x-ispa::button variant="primary" glow>Start free</x-ispa::button>');
        $dom = $this->dom($html);
        $glow = $dom->query('//*[@data-part="glow"]')->item(0);
        $this->assertSame('true', $glow->getAttribute('aria-hidden'));
        foreach (['pointer-events-none', 'absolute', 'hidden', 'depth:block'] as $class) {
            $this->assertContains($class, explode(' ', $glow->getAttribute('class')), $class);
        }
        $this->assertStringContainsString('mask-composite', $glow->getAttribute('class'));
        $sweep = $dom->query('//*[@data-part="glow-sweep"]')->item(0)->getAttribute('class');
        $this->assertStringContainsString('conic-gradient', $sweep);
        $this->assertStringContainsString('expressive:animate-spin-slow', $sweep);
        $this->assertSame('Start free', trim($this->root($html)->textContent));
    }

    public function test_button_glow_is_skipped_for_disabled_loading_link_and_text_buttons(): void
    {
        foreach (['disabled', 'loading', 'variant="link"', 'variant="text"'] as $attribute) {
            $html = $this->render("<x-ispa::button variant=\"primary\" glow {$attribute}>Go</x-ispa::button>");
            $this->assertSame(0, $this->dom($html)->query('//*[@data-part="glow"]')->length, $attribute);
        }
        $link = $this->render('<x-ispa::button glow href="/signup" variant="primary">Go</x-ispa::button>');
        $this->assertSame('a', $this->root($link)->tagName);
        $this->assertSame(1, $this->dom($link)->query('//*[@data-part="glow"]')->length);
    }
    public function test_timeline_without_progress_has_no_state_no_fill_and_no_script(): void
    {
        $html = $this->render('<x-ispa::timeline><x-ispa::timeline-item color="green">A</x-ispa::timeline-item><x-ispa::timeline-item>B</x-ispa::timeline-item></x-ispa::timeline>');
        $dom = $this->dom($html);
        $this->assertSame(0, $dom->query('//*[@data-state]')->length);
        $this->assertSame(0, $dom->query('//*[@data-part="line-fill"]')->length);
        $this->assertSame('', $this->root($html)->getAttribute('x-data'));
        $this->assertStringContainsString('bg-green-500', $html);
    }

    public function test_timeline_progress_renders_every_item_lit_with_a_full_line_so_nothing_is_hidden_without_javascript(): void
    {
        $html = $this->render('<x-ispa::timeline progress><x-ispa::timeline-item color="green">A</x-ispa::timeline-item><x-ispa::timeline-item>B</x-ispa::timeline-item></x-ispa::timeline>');
        $dom = $this->dom($html);
        $this->assertSame('ispaTimeline', $this->root($html)->getAttribute('x-data'));
        $items = $dom->query('//li');
        $this->assertSame(2, $items->length);
        foreach ($items as $li) {
            $this->assertSame('lit', $li->getAttribute('data-state'));
        }
        $fills = $dom->query('//*[@data-part="line-fill"]');
        $this->assertSame(2, $fills->length);
        $this->assertStringContainsString('[--fill:1]', $fills->item(0)->getAttribute('class'));
        // The dot takes the brand colour once lit; the item colour is not used with progress.
        $this->assertStringContainsString('[[data-state=lit]>&]:bg-primary', $dom->query('//*[@data-part="dot"]')->item(0)->getAttribute('class'));
        $this->assertStringNotContainsString('bg-green-500', $html);
    }

    public function test_timeline_item_takes_a_colour_from_data_but_no_other_css(): void
    {
        $html = $this->render('<x-ispa::timeline-item :color="$c">A</x-ispa::timeline-item>', ['c' => 'rgb(0,0,0);position:fixed;inset:0']);
        $this->assertStringNotContainsString('position:fixed', $html);
        $this->assertStringContainsString('bg-blue-500', $html);
        $this->assertStringContainsString('style="background-color: #12345678"', $this->render('<x-ispa::timeline-item color="#12345678">A</x-ispa::timeline-item>'));
        $this->assertSame('list', $this->root($this->render('<x-ispa::timeline />'))->getAttribute('role'));
    }

    public function test_none_leaves_the_colours_to_a_class_of_the_page(): void
    {
        foreach (['<x-ispa::badge variant="none" class="gold">A</x-ispa::badge>', '<x-ispa::tag color="none" class="gold">A</x-ispa::tag>', '<x-ispa::alert variant="none" class="gold">A</x-ispa::alert>'] as $view) {
            $html = $this->render($view);
            $this->assertStringContainsString('gold', $html);
            $this->assertDoesNotMatchRegularExpression('/\b(?:bg|text)-(?:surface|ink|[a-z]+-soft)/', $html);
        }
        $this->assertStringContainsString('M18 10a8 8 0 11-16 0', $this->render('<x-ispa::alert variant="none">A</x-ispa::alert>'));
    }

    public function test_badge_variant_wins_over_the_old_type_also_when_it_says_default(): void
    {
        $this->assertStringContainsString('bg-danger-soft', $this->render('<x-ispa::badge type="danger">A</x-ispa::badge>'));
        $this->assertStringContainsString('bg-surface border-border-strong', $this->render('<x-ispa::badge variant="default" type="danger">A</x-ispa::badge>'));
    }

    public function test_alert_title_is_a_heading_of_the_level_that_the_page_asks_for(): void
    {
        foreach (['' => 'h3', 'heading-level="2"' => 'h2', ':heading-level="9"' => 'h3'] as $attribute => $tag) {
            $this->assertMatchesRegularExpression("~<{$tag} [^>]*data-part=\"title\">T</{$tag}>~", $this->render("<x-ispa::alert title=\"T\" {$attribute}>x</x-ispa::alert>"));
        }
    }
}
