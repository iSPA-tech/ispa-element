<?php

namespace IspaTech\Element\Blade\Tests;

use DOMElement;
use IspaTech\Element\Blade\Support;
use Illuminate\Support\MessageBag;
use Illuminate\Support\ViewErrorBag;

/** The select family and the auto-complete: what a plain HTML form posts, old input, the error bag, ids. */
class SelectControlsTest extends TestCase
{
    private const STATUSES = "[['label' => 'Draft', 'value' => 'draft'], ['label' => 'Review', 'value' => 'review'], ['label' => 'Published', 'value' => 'published'], ['label' => 'Archived', 'value' => 'archived', 'disabled' => true]]";

    private function errors(string $name, string $message = 'Pick one.'): void
    {
        view()->share('errors', (new ViewErrorBag)->put('default', new MessageBag([$name => [$message]])));
    }

    /** `name => value` pairs a browser would post for the first form of the markup, without the field markers. */
    private function posted(string $html): array
    {
        $dom = $this->dom($html);
        $out = [];
        foreach ($dom->query('//input[@name and not(@disabled) and not(@data-part="field-marker")]') as $el) {
            $out[] = [$el->getAttribute('name'), $el->getAttribute('value')];
        }
        foreach ($dom->query('//select[@name and not(@disabled)]') as $el) {
            $selected = $dom->query('.//option[@selected and not(@disabled)]', $el)->item(0);
            if ($selected instanceof DOMElement) {
                $out[] = [$el->getAttribute('name'), $selected->getAttribute('value')];
            }
        }

        return $out;
    }

    public function test_a_plain_select_in_a_form_item_is_named_by_its_label(): void
    {
        $options = " :options=\"".self::STATUSES.'"';
        $dom = $this->dom($this->render("<x-ispa::form-item label=\"Status\"><x-ispa::select name=\"status\"{$options} /></x-ispa::form-item>"));
        $id = $dom->query('//select')->item(0)->getAttribute('id');
        $this->assertNotSame('', $id);
        $this->assertSame(1, $dom->query("//label[@for=\"{$id}\"]")->length);

        // The page's own id wins.
        $dom = $this->dom($this->render("<x-ispa::form-item label=\"Status\"><x-ispa::select id=\"mine\" name=\"status\"{$options} /></x-ispa::form-item>"));
        $this->assertSame(1, $dom->query('//label[@for="mine"]')->length);
        $this->assertSame(1, $dom->query('//select[@id="mine"]')->length);
    }

    public function test_posts_its_value_without_javascript(): void
    {
        // One value: a native select, the chosen option is selected.
        $html = $this->render("<x-ispa::select name=\"status\" value=\"review\" :options=\"".self::STATUSES."\" />");
        $dom = $this->dom($html);
        $this->assertSame(1, $dom->query('//select[@name="status"]')->length);
        $this->assertSame(0, $dom->query('//*[@role="combobox"]')->length);
        $this->assertSame([['status', 'review']], $this->posted($html));
        $this->assertSame(1, $dom->query('//option[@value="review" and @selected]')->length);
        $this->assertSame(1, $dom->query('//option[@value="archived" and @disabled]')->length);

        // The same list written as elements, with a group.
        $html = $this->render('<x-ispa::select name="city" value="3"><x-ispa::select-opt-group label="North"><x-ispa::select-option value="1">Hanoi</x-ispa::select-option><x-ispa::select-option value="2" label="Haiphong" /></x-ispa::select-opt-group><x-ispa::select-opt-group label="South"><x-ispa::select-option value="3"><strong>Can Tho</strong></x-ispa::select-option></x-ispa::select-opt-group><x-ispa::select-option value="4">Loose</x-ispa::select-option></x-ispa::select>');
        $dom = $this->dom($html);
        $this->assertSame([['city', '3']], $this->posted($html));
        $this->assertSame(['North', 'South'], array_map(fn (DOMElement $el) => $el->getAttribute('label'), iterator_to_array($dom->query('//optgroup'))));
        $this->assertSame('Can Tho', trim($dom->query('//option[@value="3"]')->item(0)->textContent));
        $this->assertSame('Haiphong', trim($dom->query('//option[@value="2"]')->item(0)->textContent));

        // Several values: the combobox, one hidden input per value under `tags[]`.
        $html = $this->render("<x-ispa::select name=\"tags\" multiple :value=\"['draft', 'published']\" :options=\"".self::STATUSES."\" />");
        $this->assertSame([['tags[]', 'draft'], ['tags[]', 'published']], $this->posted($html));
        $dom = $this->dom($html);
        $this->assertSame(1, $dom->query('//*[@role="combobox"]')->length);
        $this->assertSame(2, $dom->query('//*[@data-part="tag-list"]/*[@data-part="tag"]')->length);

        // Tags mode keeps what is not in the list.
        $html = $this->render('<x-ispa::select name="keywords[]" mode="tags" :value="[\'news\', \'free text\']" :options="[]" />');
        $this->assertSame([['keywords[]', 'news'], ['keywords[]', 'free text']], $this->posted($html));

        // One value in the combobox (search): one hidden input and the chosen text, without Alpine.
        $html = $this->render("<x-ispa::select name=\"status\" show-search value=\"review\" :options=\"".self::STATUSES."\" />");
        $dom = $this->dom($html);
        $this->assertSame([['status', 'review']], $this->posted($html));
        $value = $dom->query('//*[@data-part="value"]')->item(0);
        $this->assertSame('Review', trim($value->textContent));
        $this->assertFalse($value->hasAttribute('hidden'));
        $this->assertTrue($dom->query('//*[@data-part="placeholder"]')->item(0)->hasAttribute('hidden'));
        // The list is in the document, closed.
        $this->assertTrue($dom->query('//*[@role="listbox"]')->item(0)->hasAttribute('hidden'));
        $this->assertSame(4, $dom->query('//*[@role="option"]')->length);
        $this->assertSame('true', $dom->query('//*[@role="option" and @data-value="review"]')->item(0)->getAttribute('aria-selected'));

        // The auto-complete posts the typed text.
        $html = $this->render('<x-ispa::auto-complete name="domain" value="ispa" :options="[\'ispa.io\', \'ispa.tech\']" />');
        $this->assertSame([['domain', 'ispa']], $this->posted($html));
        $dom = $this->dom($html);
        $this->assertSame('combobox', $dom->query('//input[@name="domain"]')->item(0)->getAttribute('role'));
        $this->assertSame(2, $dom->query('//*[@role="option"]')->length);
        $this->assertTrue($dom->query('//*[@role="listbox"]')->item(0)->hasAttribute('hidden'));
    }

    public function test_refills_from_old_and_shows_the_error_bag(): void
    {
        $session = app('session.store');
        $session->put('_old_input', ['status' => 'published', 'tags' => ['draft'], 'domain' => 'typed', 'search' => 'draft']);
        request()->setLaravelSession($session);
        view()->share('errors', (new ViewErrorBag)->put('default', new MessageBag(['status' => ['x'], 'tags' => ['x'], 'domain' => ['x'], 'search' => ['x']])));

        $html = $this->render("<x-ispa::select name=\"status\" value=\"review\" :options=\"".self::STATUSES."\" />");
        $dom = $this->dom($html);
        $this->assertSame([['status', 'published']], $this->posted($html));
        $select = $dom->query('//select')->item(0);
        $this->assertSame('true', $select->getAttribute('aria-invalid'));
        $this->assertSame(Support::errorId('status'), $select->getAttribute('aria-describedby'));

        $html = $this->render("<x-ispa::select name=\"tags\" multiple :value=\"['published']\" :options=\"".self::STATUSES."\" />");
        $dom = $this->dom($html);
        $this->assertSame([['tags[]', 'draft']], $this->posted($html));
        $input = $dom->query('//*[@role="combobox"]')->item(0);
        $this->assertSame('true', $input->getAttribute('aria-invalid'));
        $this->assertContains(Support::errorId('tags'), explode(' ', $input->getAttribute('aria-describedby')));

        $html = $this->render("<x-ispa::select name=\"search\" show-search value=\"review\" :options=\"".self::STATUSES."\" />");
        $this->assertSame([['search', 'draft']], $this->posted($html));

        $html = $this->render('<x-ispa::auto-complete name="domain" value="ispa" :options="[\'ispa.io\']" />');
        $dom = $this->dom($html);
        $this->assertSame([['domain', 'typed']], $this->posted($html));
        $input = $dom->query('//input[@name="domain"]')->item(0);
        $this->assertSame('true', $input->getAttribute('aria-invalid'));
        $this->assertSame(Support::errorId('domain'), $input->getAttribute('aria-describedby'));

        // Without an error the attributes are absent.
        view()->share('errors', new ViewErrorBag);
        $input = $this->dom($this->render('<x-ispa::auto-complete name="domain" :options="[]" />'))->query('//input[@name="domain"]')->item(0);
        $this->assertFalse($input->hasAttribute('aria-invalid'));
        $this->assertFalse($input->hasAttribute('aria-describedby'));
    }

    /** The description of the page stays, and the message of the field comes after it. */
    #[\PHPUnit\Framework\Attributes\DataProvider('described')]
    public function test_the_page_description_and_the_error_are_both_kept(string $blade, string $xpath): void
    {
        $this->errors('x');
        $dom = $this->dom($this->render($blade));
        $controls = $dom->query($xpath);
        $this->assertGreaterThan(0, $controls->length);
        foreach ($controls as $el) {
            $ids = explode(' ', $el->getAttribute('aria-describedby'));
            $this->assertSame('hint', $ids[0]);
            $this->assertSame(Support::errorId('x'), end($ids));
        }
        $this->assertSame($controls->length, $dom->query('//*[contains(@aria-describedby, "hint")]')->length);
    }

    public static function described(): array
    {
        return [
            'cascader' => ['<x-ispa::cascader name="x" aria-describedby="hint" :options="[]" />', '//select|//*[@role="combobox"]'],
            'select' => ['<x-ispa::select name="x" aria-describedby="hint" :options="[]" />', '//select'],
            'auto-complete' => ['<x-ispa::auto-complete name="x" aria-describedby="hint" :options="[]" />', '//input[@role="combobox"]'],
            'radio-group' => ['<x-ispa::radio-group name="x" aria-describedby="hint" :options="[\'a\']" />', '//*[@role="radiogroup"]'],
            'checkbox-group' => ['<x-ispa::checkbox-group name="x" aria-describedby="hint" :options="[]" />', '//*[@role="group"]'],
            'color-input' => ['<x-ispa::color-input name="x" aria-describedby="hint" />', '//*[@data-part="field"]//input'],
            'otp-input' => ['<x-ispa::otp-input name="x" aria-describedby="hint" />', '//input[@name="x"]'],
        ];
    }

    public function test_two_instances_have_distinct_ids(): void
    {
        $samples = [
            "<x-ispa::select name=\"a\" show-search :options=\"".self::STATUSES."\" />",
            "<x-ispa::select name=\"b\" multiple :options=\"".self::STATUSES."\" />",
            "<x-ispa::select name=\"c\" aria-label=\"Native\" :options=\"".self::STATUSES."\" />",
            '<x-ispa::auto-complete name="d" :options="[\'one\', \'two\']" />',
        ];
        foreach ($samples as $sample) {
            $html = $this->render($sample."\n".$sample);
            $dom = $this->dom($html);
            $ids = array_map(fn (DOMElement $el) => $el->getAttribute('id'), iterator_to_array($dom->query('//*[@id]')));
            $this->assertSame($ids, array_values(array_unique($ids)), "{$sample}: two instances share an id");
            foreach (['aria-controls', 'aria-activedescendant', 'aria-labelledby'] as $attribute) {
                foreach ($dom->query("//*[@{$attribute}]") as $el) {
                    foreach (explode(' ', $el->getAttribute($attribute)) as $target) {
                        $this->assertContains($target, $ids, "{$attribute}=\"{$target}\" points at nothing");
                    }
                }
            }
        }
    }

    public function test_renders_the_closed_combobox_parts_and_the_placeholder(): void
    {
        $html = $this->render("<x-ispa::select name=\"status\" show-search allow-clear placeholder=\"Status\" :options=\"".self::STATUSES."\" />");
        $dom = $this->dom($html);
        $placeholder = $dom->query('//*[@data-part="placeholder"]')->item(0);
        $this->assertSame('Status', trim($placeholder->textContent));
        $this->assertFalse($placeholder->hasAttribute('hidden'));
        $this->assertTrue($dom->query('//*[@data-part="value"]')->item(0)->hasAttribute('hidden'));
        $input = $dom->query('//*[@role="combobox"]')->item(0);
        $this->assertSame('false', $input->getAttribute('aria-expanded'));
        $this->assertSame('listbox', $input->getAttribute('aria-haspopup'));
        $this->assertSame('list', $input->getAttribute('aria-autocomplete'));
        // The visible input carries no name: the hidden input does.
        $this->assertFalse($input->hasAttribute('name'));
        $this->assertSame([['status', '']], $this->posted($html));
        $this->assertSame(1, $dom->query('//*[@data-part="clear"]')->length);
    }

    public function test_native_select_keeps_the_placeholder_as_an_empty_option(): void
    {
        $html = $this->render("<x-ispa::select name=\"status\" placeholder=\"Pick\" :options=\"".self::STATUSES."\" />");
        $dom = $this->dom($html);
        $first = $dom->query('//option')->item(0);
        $this->assertSame('', $first->getAttribute('value'));
        $this->assertSame('Pick', trim($first->textContent));
        // The empty option is a prompt, not a value: nothing is posted until a choice is made.
        $this->assertSame([], $this->posted($html));
    }

    public function test_select_merges_class_on_the_root_and_the_rest_on_the_control(): void
    {
        $html = $this->render("<x-ispa::select name=\"status\" class=\"w-56\" aria-label=\"Status\" data-testid=\"s\" :options=\"".self::STATUSES."\" />");
        $root = $this->root($html);
        $this->assertStringContainsString('w-56', $root->getAttribute('class'));
        $this->assertStringContainsString('i-select', $root->getAttribute('class'));
        $select = $this->dom($html)->query('//select')->item(0);
        $this->assertSame('Status', $select->getAttribute('aria-label'));
        $this->assertSame('s', $select->getAttribute('data-testid'));
    }

    public function test_the_filter_text_escapes_option_labels(): void
    {
        $html = $this->render('<x-ispa::select name="x" show-search :options="[[\'label\' => \'<b>Bold</b> & co\', \'value\' => \'a&b\']]" />');
        $this->assertStringNotContainsString('<b>Bold', $html);
        $option = $this->dom($html)->query('//*[@role="option"]')->item(0);
        $this->assertSame('a&b', $option->getAttribute('data-value'));
        $this->assertSame('<b>Bold</b> & co', $option->getAttribute('data-label'));
    }

    private const PEOPLE = "[['label' => 'Nguyễn Văn An', 'value' => 1, 'description' => 'an.nguyen', 'avatar' => 'https://example.test/an.png'], ['label' => 'Trần Thị Bình', 'value' => 2, 'description' => 'binh.tran', 'avatar' => '']]";

    public function test_combobox_options_take_an_avatar_and_a_second_line(): void
    {
        $html = $this->render('<x-ispa::select name="owner" show-search :value="2" :options="'.self::PEOPLE.'" />');
        $dom = $this->dom($html);
        $first = $dom->query('//*[@role="option"]')->item(0);
        $second = $dom->query('//*[@role="option"]')->item(1);
        $this->assertStringContainsString('h-12', $first->getAttribute('class'));
        // Named by its two lines: a name of its own would not match the text on the screen.
        $this->assertFalse($first->hasAttribute('aria-label'));
        $this->assertSame('an.nguyen', $first->getAttribute('data-description'));
        $this->assertSame('', $dom->query('.//img[@data-part="option-avatar"]', $first)->item(0)->getAttribute('alt'));
        $this->assertSame('an.nguyen', trim($dom->query('.//*[@data-part="option-description"]', $first)->item(0)->textContent));
        // An empty avatar draws initials, decorative.
        $this->assertSame('TT', trim($dom->query('.//*[@data-part="option-avatar"]', $second)->item(0)->textContent));
        $this->assertSame('true', $dom->query('.//*[@data-part="option-avatar"]', $second)->item(0)->getAttribute('aria-hidden'));
        // The chosen value, and the content Alpine copies into the field, are the label only.
        $this->assertSame('Trần Thị Bình', trim($dom->query('//*[@data-part="value"]')->item(0)->textContent));
        $this->assertSame('Nguyễn Văn An', trim($dom->query('.//*[@data-part="option-content"]', $first)->item(0)->textContent));
        $this->assertStringContainsString('u0022rich\u0022:true', $this->root($html)->getAttribute('x-data'));
    }

    public function test_combobox_tags_show_the_small_avatar(): void
    {
        $html = $this->render('<x-ispa::select name="owners" multiple :value="[1, 2]" :options="'.self::PEOPLE.'" />');
        $dom = $this->dom($html);
        $this->assertSame(1, $dom->query('//*[@data-part="tag"][@data-value="1"]/img[@data-part="tag-avatar"]')->length);
        $this->assertSame('TT', trim($dom->query('//*[@data-part="tag"][@data-value="2"]/*[@data-part="tag-avatar"]')->item(0)->textContent));
        $this->assertSame('Trần Thị Bình', trim($dom->query('//*[@data-part="tag"][@data-value="2"]/*[@data-part="tag-label"]')->item(0)->textContent));
        // Alpine takes the avatar of a tag from the option.
        $this->assertSame(2, $dom->query('//*[@role="option"]//template[@data-part="tag-avatar-template"]')->length);
    }

    public function test_plain_options_keep_their_single_line_rows(): void
    {
        $html = $this->render('<x-ispa::select name="s" show-search :options="'.self::STATUSES.'" />');
        $dom = $this->dom($html);
        $this->assertStringContainsString('h-8', $dom->query('//*[@role="option"]')->item(0)->getAttribute('class'));
        $this->assertSame(0, $dom->query('//*[@data-part="option-avatar" or @data-part="option-description"]')->length);
        $this->assertStringContainsString('u0022rich\u0022:false', $this->root($html)->getAttribute('x-data'));
        // The native select shows the label only.
        $native = $this->render('<x-ispa::select name="owner" :options="'.self::PEOPLE.'" />');
        $this->assertSame(0, $this->dom($native)->query('//img')->length);
    }

    private function flashOld(array $input): void
    {
        $store = app('session.store');
        $store->flashInput($input);
        request()->setLaravelSession($store);
    }

    public function test_an_emptied_multiple_select_stays_empty_and_another_form_does_not_touch_it(): void
    {
        $select = "<x-ispa::select name=\"tags\" multiple :value=\"['draft', 'review']\" :options=\"".self::STATUSES."\" />";
        $marker = $this->dom($this->render('<x-ispa::form method="post">'.$select.'</x-ispa::form>'))->query('//input[@data-part="field-marker"]')->item(0);
        $this->assertSame(['_ispa_fields[]', 'tags'], [$marker->getAttribute('name'), $marker->getAttribute('value')]);

        // Posted with this select in it and no value: the person emptied it.
        $this->flashOld(['email' => 'x', '_ispa_fields' => ['tags']]);
        $this->assertSame([], $this->posted($this->render($select)));
        // Posted by another form of the page: the value the page gives stays.
        $this->flashOld(['email' => 'x']);
        $this->assertSame([['tags[]', 'draft'], ['tags[]', 'review']], $this->posted($this->render($select)));
        // A disabled select posts nothing, so it leaves no marker.
        $this->assertStringNotContainsString('ispa-field:', $this->render('<x-ispa::select name="tags" multiple disabled :options="[1]" />'));
    }

    public function test_an_option_with_an_empty_value_can_be_the_chosen_one(): void
    {
        $options = "[['label' => 'All', 'value' => ''], ['label' => 'Open', 'value' => 'open']]";
        $native = "<x-ispa::select name=\"state\" value=\"\" placeholder=\"Pick\" :options=\"{$options}\" />";
        $dom = $this->dom($this->render($native));
        $this->assertSame(2, $dom->query('//option')->length);
        $this->assertSame('All', trim($dom->query('//option[@selected]')->item(0)->textContent));
        $dom = $this->dom($this->render("<x-ispa::select name=\"state\" show-search value=\"\" :options=\"{$options}\" />"));
        $this->assertSame('All', trim($dom->query('//*[@data-part="value"]')->item(0)->textContent));
        // Nothing chosen is still the prompt.
        $dom = $this->dom($this->render("<x-ispa::select name=\"state\" placeholder=\"Pick\" :options=\"{$options}\" />"));
        $this->assertSame('Pick', trim($dom->query('//option[@selected]')->item(0)->textContent));
        // Laravel flashes the posted '' as null.
        $this->flashOld(['state' => null]);
        $dom = $this->dom($this->render(str_replace('value=""', 'value="open"', $native)));
        $this->assertSame('All', trim($dom->query('//option[@selected]')->item(0)->textContent));
    }

    public function test_the_combobox_is_described_by_its_chosen_labels_and_can_be_found_by_its_name(): void
    {
        $dom = $this->dom($this->render("<x-ispa::form-item label=\"Tags\" name=\"tags\"><x-ispa::select name=\"tags[]\" multiple aria-describedby=\"hint\" placeholder=\"Pick\" :value=\"['draft', 'review']\" :options=\"".self::STATUSES."\" /></x-ispa::form-item>"));
        $input = $dom->query('//*[@role="combobox"]')->item(0);
        [$hint, $value] = explode(' ', $input->getAttribute('aria-describedby'));
        $this->assertSame('hint', $hint);
        $this->assertSame('Draft, Review', $dom->query("//*[@id='{$value}']")->item(0)->textContent);
        $this->assertSame('tags', $input->getAttribute('data-field'));
        // The label names it, so the placeholder must not take its place.
        $this->assertSame($input->getAttribute('id'), $dom->query('//label')->item(0)->getAttribute('for'));
        $this->assertFalse($input->hasAttribute('aria-label'));
        $this->assertSame('Pick', $input->getAttribute('placeholder'));
    }

    /** What a page writes: the options of the chosen values only, whether they come from the record or from the last request. */
    private function remote(string $attributes = '', mixed $value = null): string
    {
        return $this->render('<x-ispa::select name="student_id" remote="/students?active=1" :value="$value" :options="$labels" '.$attributes.' />', [
            'value' => $value,
            'labels' => fn (array $ids) => array_map(fn ($id) => ['value' => $id, 'label' => "Student <{$id}>"], $ids),
        ]);
    }

    public function test_a_remote_select_draws_only_the_chosen_option_and_posts_its_id(): void
    {
        $html = $this->remote(value: 7);
        $dom = $this->dom($html);
        $this->assertSame([['student_id', '7']], $this->posted($html));
        $this->assertSame('Student <7>', trim($dom->query('//*[@data-part="value"]')->item(0)->textContent));
        $this->assertSame(1, $dom->query('//*[@data-part="rows"]//*[@role="option"]')->length);
        $this->assertStringContainsString('"url":"\/students?active=1","param":"q","min":0,"wait":300,"map":{}', html_entity_decode(json_decode('"'.preg_replace('/^.*JSON\.parse\(\'(.*?)\'\).*$/s', '$1', html_entity_decode($html, ENT_QUOTES)).'"') ?? ''));
        $this->assertSame(1, $dom->query('//*[@role="status" and @data-part="live"]')->length);
    }

    public function test_a_remote_select_without_a_value_asks_the_page_for_nothing(): void
    {
        $html = $this->render('<x-ispa::select name="a" remote="/a" :options="$labels" />', ['labels' => fn () => $this->fail('no value, no query')]);
        $this->assertSame([['a', '']], $this->posted($html));
    }

    public function test_a_remote_select_keeps_the_label_of_the_old_input(): void
    {
        $this->app['request']->setLaravelSession($this->app['session.store']);
        $this->app['session.store']->flashInput(['student_id' => '9']);
        $html = $this->remote(value: 7);
        $this->assertSame([['student_id', '9']], $this->posted($html));
        $this->assertStringContainsString('Student &lt;9&gt;', $html);
        $this->assertStringNotContainsString('Student &lt;7&gt;', $html);
    }

    public function test_a_remote_select_takes_several_values_and_a_second_line(): void
    {
        $html = $this->remote('multiple :remote-map="[\'description\' => \'email\']" min-length="2"', [1, 2]);
        $this->assertSame([['student_id[]', '1'], ['student_id[]', '2']], $this->posted($html));
        $this->assertStringContainsString('data-part="option-description"', $html);
        $this->assertStringContainsString('Type at least 2 characters', html_entity_decode($html));
        $this->assertStringNotContainsString('option-description', $this->remote());
    }
}
