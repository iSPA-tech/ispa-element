<?php

namespace IspaTech\Element\Blade\Tests;

use DOMElement;
use DOMXPath;
use Illuminate\Support\MessageBag;
use Illuminate\Support\ViewErrorBag;
use IspaTech\Element\Blade\Support;
use PHPUnit\Framework\Attributes\DataProvider;

/**
 * The choice and text controls: input, textarea, input-number, checkbox, checkbox-group, radio, radio-group,
 * radio-button, rate and slider. They post under their name without JavaScript, refill from the last request, and
 * show the error bag.
 */
class ChoiceControlsTest extends TestCase
{
    private const DAYS = "[['label' => 'Mon', 'value' => 'mon'], ['label' => 'Tue', 'value' => 'tue'], ['label' => 'Wed', 'value' => 'wed', 'disabled' => true]]";

    /**
     * For each control: the markup, the name it posts under, the element that carries the name, how that element
     * reads its posted value, and the last request that should refill it.
     *
     * @return array<string, array{0: string, 1: string, 2: string, 3: string, 4: array<string, mixed>, 5: string}>
     */
    public static function controls(): array
    {
        $days = self::DAYS;

        return [
            'input' => ['<x-ispa::input name="title" value="Hello" />', 'title', '//input[@name="title"]', 'Hello', ['title' => 'From old'], 'From old'],
            'textarea' => ['<x-ispa::textarea name="bio" value="Hello" />', 'bio', '//textarea[@name="bio"]', 'Hello', ['bio' => 'From old'], 'From old'],
            'input-number' => ['<x-ispa::input-number name="qty" :model-value="3" />', 'qty', '//input[@name="qty"]', '3', ['qty' => '8'], '8'],
            'checkbox' => ['<x-ispa::checkbox name="agree" value="yes" :model-value="true">Agree</x-ispa::checkbox>', 'agree', '//input[@name="agree"]', 'yes', ['agree' => 'yes', 'other' => 'x'], 'yes'],
            'checkbox-group' => ["<x-ispa::checkbox-group name=\"days\" :model-value=\"['mon']\" :options=\"{$days}\" />", 'days[]', '//input[@name="days[]"][@value="mon"]', 'mon', ['days' => ['tue']], 'tue'],
            'radio' => ['<x-ispa::radio-group name="plan" model-value="pro"><x-ispa::radio value="pro">Pro</x-ispa::radio><x-ispa::radio value="team">Team</x-ispa::radio></x-ispa::radio-group>', 'plan', '//input[@name="plan"][@value="pro"]', 'pro', ['plan' => 'team'], 'team'],
            'radio-group' => ["<x-ispa::radio-group name=\"plan\" model-value=\"pro\" :options=\"[['label' => 'Pro', 'value' => 'pro'], ['label' => 'Team', 'value' => 'team']]\" />", 'plan', '//input[@name="plan"][@value="pro"]', 'pro', ['plan' => 'team'], 'team'],
            'radio-button' => ['<x-ispa::radio-group name="view" model-value="list"><x-ispa::radio-button value="list">List</x-ispa::radio-button><x-ispa::radio-button value="board">Board</x-ispa::radio-button></x-ispa::radio-group>', 'view', '//input[@name="view"][@value="list"]', 'list', ['view' => 'board'], 'board'],
            'rate' => ['<x-ispa::rate name="score" :model-value="3" />', 'score', '//input[@name="score"][@checked]', '3', ['score' => '5'], '5'],
            'slider' => ['<x-ispa::slider name="volume" :model-value="40" />', 'volume', '//input[@name="volume"]', '40', ['volume' => '70'], '70'],
        ];
    }

    /** The last request's input, as a redirect back leaves it: flashed to the session the request reads. */
    private function flashOld(array $input): void
    {
        $store = $this->app['session.store'];
        $store->flashInput($input);
        request()->setLaravelSession($store);
    }

    private function withErrors(string $name): void
    {
        view()->share('errors', (new ViewErrorBag)->put('default', new MessageBag([$name => ['Not valid.']])));
    }

    /** The value a control posts: the checked radios and checkboxes, or the value of a text control. */
    private function posted(DOMXPath $dom, string $name): array
    {
        $out = [];
        foreach ($dom->query('//input[@name]|//textarea[@name]') as $el) {
            /** @var DOMElement $el */
            if ($el->getAttribute('name') !== $name) {
                continue;
            }
            if ($el->tagName === 'input' && in_array($el->getAttribute('type'), ['checkbox', 'radio'], true) && ! $el->hasAttribute('checked')) {
                continue;
            }
            $out[] = $el->tagName === 'textarea' ? trim($el->textContent) : $el->getAttribute('value');
        }

        return $out;
    }

    #[DataProvider('controls')]
    public function test_posts_its_value_without_javascript(string $blade, string $name, string $xpath, string $value, mixed ...$rest): void
    {
        $dom = $this->dom($this->render('<form method="post">'.$blade.'</form>'));
        $el = $dom->query($xpath)->item(0);

        $this->assertInstanceOf(DOMElement::class, $el, "no element at {$xpath}");
        $this->assertSame($name, $el->getAttribute('name'));
        $this->assertSame([$value], array_values(array_filter($this->posted($dom, $name), fn ($v) => $v === $value)));
        $this->assertStringNotContainsString('x-cloak', $dom->document->saveHTML());
    }

    #[DataProvider('controls')]
    public function test_refills_from_old_and_shows_the_error_bag(string $blade, string $name, string $xpath, string $value, array $old, string $expected): void
    {
        $this->flashOld($old);
        $this->withErrors(Support::dotName($name));
        $dom = $this->dom($this->render($blade));

        $this->assertSame([$expected], $this->posted($dom, $name), 'the control did not refill from old()');
        // The control that carries the name says it is invalid and points at the form item's message.
        $hosts = $dom->query('//input[@name="'.$name.'"]|//textarea[@name="'.$name.'"]');
        $invalid = $dom->query('//*[@aria-invalid="true"]');
        $this->assertGreaterThan(0, $invalid->length, 'nothing is marked aria-invalid');
        foreach ($invalid as $el) {
            $this->assertSame(Support::errorId(Support::dotName($name)), $el->getAttribute('aria-describedby'));
        }
        $this->assertGreaterThan(0, $hosts->length);
    }

    /** A page with no failed request shows no error. */
    #[DataProvider('controls')]
    public function test_is_valid_without_an_error(string $blade, mixed ...$rest): void
    {
        $dom = $this->dom($this->render($blade));
        $this->assertSame(0, $dom->query('//*[@aria-invalid="true"]')->length);
    }

    public function test_two_instances_have_distinct_ids(): void
    {
        foreach (self::controls() as $id => [$blade]) {
            $html = $this->render($blade."\n".$blade);
            $dom = $this->dom($html);
            $ids = array_map(fn (DOMElement $el) => $el->getAttribute('id'), iterator_to_array($dom->query('//*[@id]')));
            $this->assertSame($ids, array_values(array_unique($ids)), "{$id}: two instances share an id");

            foreach (['aria-labelledby', 'aria-controls', 'aria-describedby', 'for'] as $attribute) {
                foreach ($dom->query("//*[@{$attribute}]") as $el) {
                    foreach (explode(' ', $el->getAttribute($attribute)) as $target) {
                        $this->assertContains($target, $ids, "{$id}: {$attribute}=\"{$target}\" points at nothing");
                    }
                }
            }
        }
    }

    public function test_input_suggest_renders_a_live_region_for_an_email_field_only(): void
    {
        $off = $this->render('<x-ispa::input type="email" name="e" />');
        $this->assertStringNotContainsString('data-part="suggestion"', $off);
        $this->assertStringContainsString('h-8', $this->root($off)->getAttribute('class'));
        $this->assertStringNotContainsString('ispaEmailSuggest', $off);
        $this->assertStringNotContainsString('data-part="suggestion"', $this->render('<x-ispa::input type="text" name="e" suggest />'));

        $html = $this->render('<x-ispa::input type="email" name="e" suggest />');
        $dom = $this->dom($html);
        $region = $dom->query('//*[@data-part="suggestion"]')->item(0);
        $this->assertSame('polite', $region->getAttribute('aria-live'));
        $this->assertStringContainsString('basis-full', $region->getAttribute('class'));
        $this->assertSame('Did you mean {email}?', $region->getAttribute('data-template'));
        $this->assertStringContainsString('ispaEmailSuggest', $region->getAttribute('x-data'));
        $text = $dom->query('//*[@data-part="suggestion-text"]')->item(0);
        $this->assertTrue($text->hasAttribute('hidden'));
        $this->assertSame('button', $dom->query('//*[@data-part="apply"]')->item(0)->getAttribute('type'));
        $this->assertSame('', trim($region->textContent));
        $root = $this->root($html)->getAttribute('class');
        $this->assertStringContainsString('flex-wrap', $root);
        $this->assertStringContainsString('[&>:not([data-part=suggestion])]:h-8', $root);
        $this->assertDoesNotMatchRegularExpression('/(^|\s)h-8(\s|$)/', $root);
    }

    public function test_input_suggest_domains_and_language(): void
    {
        $html = $this->render('<x-ispa::input type="email" suggest :suggest-domains="[\'company.vn\']" size="lg" />');
        $this->assertStringContainsString('company.vn', $this->dom($html)->query('//*[@data-part="suggestion"]')->item(0)->getAttribute('x-data'));
        $this->assertStringContainsString('[&>:not([data-part=suggestion])]:h-10', $this->root($html)->getAttribute('class'));
        $this->app->setLocale('vi');
        $this->assertSame('Ý bạn là {email}?', $this->dom($this->render('<x-ispa::input type="email" suggest />'))->query('//*[@data-part="suggestion"]')->item(0)->getAttribute('data-template'));
    }

    public function test_input_types_and_parts(): void
    {
        // Password: a show and hide button that waits for Alpine; the field is a password field.
        $password = $this->dom($this->render('<x-ispa::input type="password" name="pw" />'));
        $this->assertSame('password', $password->query('//input[@name="pw"]')->item(0)->getAttribute('type'));
        $this->assertSame(1, $password->query('//*[@data-part="visibility"]')->length);
        $this->assertSame('Show password', $password->query('//*[@data-part="visibility"]')->item(0)->getAttribute('aria-label'));
        $this->assertSame(0, $this->dom($this->render('<x-ispa::input type="password" :visibility-toggle="false" />'))->query('//*[@data-part="visibility"]')->length);
        // A tab stop with one name: the pressed state says whether the password shows.
        $this->assertFalse($password->query('//*[@data-part="visibility"]')->item(0)->hasAttribute('tabindex'));
        $this->assertFalse($password->query('//*[@data-part="visibility"]')->item(0)->hasAttribute('x-bind:aria-label'));

        // HTML drops the first line break of a textarea: a text that starts with one gets one more.
        $this->assertStringContainsString(">\n\nsecond line</textarea>", $this->render('<x-ispa::textarea :value="$t" />', ['t' => "\nsecond line"]));
        $this->assertStringContainsString('>first</textarea>', $this->render('<x-ispa::textarea value="first" />'));
        // Enter that confirms an input method's candidate is not a search.
        $this->assertStringContainsString('isComposing', $this->dom($this->render('<x-ispa::input type="search" name="q" />'))->query('//input[@name="q"]')->item(0)->getAttribute('x-on:keydown.enter'));

        // Search: a native text field with a submit button, so the form searches without JavaScript.
        $search = $this->dom($this->render('<x-ispa::input type="search" name="q" />'));
        $this->assertSame('text', $search->query('//input[@name="q"]')->item(0)->getAttribute('type'));
        $button = $search->query('//*[@data-part="search"]')->item(0);
        $this->assertSame('submit', $button->getAttribute('type'));
        $this->assertSame('Search', $button->getAttribute('aria-label'));

        // Count: the server writes the starting count; the limit follows it.
        $count = $this->dom($this->render('<x-ispa::input name="n" value="Xin chào 👋" show-count :maxlength="60" />'));
        $this->assertSame('10 / 60', trim($count->query('//*[@data-part="count"]')->item(0)->textContent));

        // Clear: only on a field with a value, and only with allow-clear; it is a button that waits for Alpine.
        $this->assertSame(1, $this->dom($this->render('<x-ispa::input value="x" allow-clear />'))->query('//*[@data-part="clear"]')->length);
        $this->assertSame(0, $this->dom($this->render('<x-ispa::input value="x" />'))->query('//*[@data-part="clear"]')->length);
        $this->assertSame(0, $this->dom($this->render('<x-ispa::input value="x" allow-clear disabled />'))->query('//*[@data-part="clear"]')->length);

        // Addons, and a disabled field.
        $addons = $this->dom($this->render('<x-ispa::input addon-before="https://" addon-after=".vn" disabled name="site" />'));
        $this->assertSame('https://', trim($addons->query('//*[@data-part="addon-before"]')->item(0)->textContent));
        $this->assertSame('.vn', trim($addons->query('//*[@data-part="addon-after"]')->item(0)->textContent));
        $this->assertTrue($addons->query('//input[@name="site"]')->item(0)->hasAttribute('disabled'));

        // Size: the height of the control scale.
        $this->assertStringContainsString('h-10', $this->root($this->render('<x-ispa::input size="lg" />'))->getAttribute('class'));
        $this->assertStringContainsString('h-8', $this->root($this->render('<x-ispa::input size="nope" />'))->getAttribute('class'));

        // `class` goes to the root and the rest goes to the input; the page's width replaces the default.
        $attrs = $this->dom($this->render('<x-ispa::input class="w-40" autocomplete="off" data-testid="name" />'));
        $this->assertSame('w-40', array_values(array_intersect(explode(' ', $attrs->query('//body/*')->item(0)->getAttribute('class')), ['w-40', 'w-full']))[0]);
        $this->assertSame('off', $attrs->query('//input')->item(0)->getAttribute('autocomplete'));
        $this->assertSame('name', $attrs->query('//input')->item(0)->getAttribute('data-testid'));
    }

    public function test_textarea_rows_count_and_auto_size(): void
    {
        $dom = $this->dom($this->render('<x-ispa::textarea name="bio" :rows="3" show-count :maxlength="200" value="Dòng một" />'));
        $this->assertSame('3', $dom->query('//textarea')->item(0)->getAttribute('rows'));
        $this->assertSame('8 / 200', trim($dom->query('//*[@data-part="count"]')->item(0)->textContent));

        // Auto size: the field grows with its text by itself (field-sizing), bounded by the rows.
        $auto = $this->dom($this->render('<x-ispa::textarea :auto-size="[\'minRows\' => 2, \'maxRows\' => 5]" />'));
        $area = $auto->query('//textarea')->item(0);
        $this->assertStringContainsString('field-sizing-content', $area->getAttribute('class'));
        $this->assertStringContainsString('min-height: calc(2 * 22px + 10px)', $area->getAttribute('style'));
        $this->assertStringContainsString('max-height: calc(5 * 22px + 10px)', $area->getAttribute('style'));
    }

    public function test_input_number_is_a_text_field_with_a_spinbutton_role(): void
    {
        $dom = $this->dom($this->render('<x-ispa::input-number name="ratio" :model-value="0.5" :min="0" :max="1" :step="0.05" :precision="2" />'));
        $input = $dom->query('//input[@name="ratio"]')->item(0);
        $this->assertSame('text', $input->getAttribute('type'));
        $this->assertSame('decimal', $input->getAttribute('inputmode'));
        $this->assertSame('spinbutton', $input->getAttribute('role'));
        // The precision fixes the decimals of the starting text.
        $this->assertSame('0.50', $input->getAttribute('value'));
        $this->assertSame('0.5', $input->getAttribute('aria-valuenow'));
        $this->assertSame('0', $input->getAttribute('aria-valuemin'));
        $this->assertSame('1', $input->getAttribute('aria-valuemax'));

        // The steppers wait for Alpine; none is rendered for a disabled field.
        $this->assertTrue($dom->query('//*[@data-part="controls"]')->item(0)->hasAttribute('hidden'));
        $this->assertSame(2, $dom->query('//*[@data-part="controls"]//button')->length);
        $this->assertSame(0, $this->dom($this->render('<x-ispa::input-number disabled />'))->query('//*[@data-part="controls"]')->length);
        $this->assertSame(0, $this->dom($this->render('<x-ispa::input-number :controls="false" />'))->query('//*[@data-part="controls"]')->length);

        // The Alpine options are the limits, step and precision.
        $this->assertStringContainsString('ispaInputNumber(', $this->root($this->render('<x-ispa::input-number :min="1" :max="10" />'))->getAttribute('x-data'));
    }

    public function test_input_number_stepper_look(): void
    {
        $dom = $this->dom($this->render('<x-ispa::input-number look="stepper" name="qty" :model-value="5" :min="1" :max="5" :precision="0" />'));
        $down = $dom->query('//button[@data-part="down"]')->item(0);
        $up = $dom->query('//button[@data-part="up"]')->item(0);
        $this->assertSame('Decrease', $down->getAttribute('aria-label'));
        $this->assertSame('Increase', $up->getAttribute('aria-label'));
        // The buttons keep their room and wait for Alpine; the plus button is disabled at max.
        $this->assertTrue($down->hasAttribute('data-pending'));
        $this->assertFalse($down->hasAttribute('disabled'));
        $this->assertTrue($up->hasAttribute('disabled'));
        $this->assertSame(0, $dom->query('//*[@data-part="controls"]')->length);
        $input = $dom->query('//input[@name="qty"]')->item(0);
        $this->assertSame('numeric', $input->getAttribute('inputmode'));
        $this->assertStringContainsString('text-center', $input->getAttribute('class'));
        $this->assertSame('stepper', $this->root($this->render('<x-ispa::input-number look="stepper" />'))->getAttribute('data-look'));
        $this->assertSame(0, $this->dom($this->render('<x-ispa::input-number look="stepper" :controls="false" />'))->query('//button')->length);
        $this->assertSame(0, $this->dom($this->render('<x-ispa::input-number />'))->query('//button[@data-pending]')->length);
    }

    public function test_checkbox_states(): void
    {
        $dom = $this->dom($this->render('<x-ispa::checkbox indeterminate>All</x-ispa::checkbox>'));
        $this->assertSame('mixed', $dom->query('//input')->item(0)->getAttribute('aria-checked'));
        $this->assertSame('checkbox', $dom->query('//input')->item(0)->getAttribute('type'));

        $disabled = $this->dom($this->render('<x-ispa::checkbox disabled :model-value="true" />'));
        $this->assertTrue($disabled->query('//input')->item(0)->hasAttribute('disabled'));
        $this->assertTrue($disabled->query('//input')->item(0)->hasAttribute('checked'));

        // A form that came back from a failed request with the box unticked leaves it unticked.
        $this->flashOld(['other' => 'x', '_ispa_fields' => ['agree']]);
        $unticked = $this->dom($this->render('<x-ispa::checkbox name="agree" :model-value="true" />'));
        $this->assertFalse($unticked->query('//input[@name="agree"]')->item(0)->hasAttribute('checked'));
    }

    /** Each control with a value, and how many of its boxes are ticked before a request. */
    public static function emptiable(): array
    {
        return [
            'checkbox' => ['<x-ispa::checkbox name="agree" :model-value="true">Agree</x-ispa::checkbox>', 'agree', 1],
            'checkbox-group' => ['<x-ispa::checkbox-group name="agree" :model-value="[\'a\', \'b\']" :options="[\'a\', \'b\', \'c\']" />', 'agree', 2],
            'checkbox-group slot' => ['<x-ispa::checkbox-group name="agree" :model-value="[\'a\']"><x-ispa::checkbox value="a">A</x-ispa::checkbox><x-ispa::checkbox value="b">B</x-ispa::checkbox></x-ispa::checkbox-group>', 'agree', 1],
            'chip-group' => ['<x-ispa::chip-group name="agree" label="L" multiple :model-value="[\'a\', \'b\']" :options="[[\'value\' => \'a\'], [\'value\' => \'b\'], [\'value\' => \'c\']]" />', 'agree', 2],
            'nested name' => ['<x-ispa::checkbox name="user[agree]" :model-value="true" />', 'user.agree', 1],
        ];
    }

    #[DataProvider('emptiable')]
    public function test_an_emptied_control_stays_empty_and_one_of_another_form_keeps_its_value(string $blade, string $key, int $ticked): void
    {
        $count = fn (): int => $this->dom($this->render($blade))->query('//input[@checked]')->length;
        $markers = $this->dom($this->render('<x-ispa::form method="post">'.$blade.'</x-ispa::form>'))->query('//input[@type="hidden"][@name="_ispa_fields[]"][@data-part="field-marker"]');
        $this->assertSame(1, $markers->length, 'one marker for the whole control');
        $this->assertSame($key, $markers->item(0)->getAttribute('value'));

        $this->assertSame($ticked, $count());
        $this->flashOld(['email' => 'x', '_ispa_fields' => ['newsletter']]);
        $this->assertSame($ticked, $count(), 'another form failed: the value stays');
        $this->flashOld(['email' => 'x', '_ispa_fields' => [$key]]);
        $this->assertSame(0, $count(), 'this form failed with nothing chosen');

        // In a form the page writes itself nothing extra is sent, and old input alone means the control was emptied.
        $this->assertStringNotContainsString('_ispa_fields', $this->render('<form>'.$blade.'</form>'));
        $this->flashOld(['email' => 'x']);
        $this->assertSame(0, $count(), 'a plain form failed with nothing chosen');
    }

    public function test_no_marker_without_a_name_or_when_disabled(): void
    {
        foreach (['<x-ispa::checkbox />', '<x-ispa::checkbox name="a" disabled />', '<x-ispa::checkbox-group name="a" disabled :options="[1]" />', '<x-ispa::chip-group label="L" :options="[[\'value\' => 1]]" />'] as $blade) {
            $this->assertStringNotContainsString('ispa-field:', $this->render($blade), $blade);
        }
    }

    public function test_boxes_in_the_slot_of_a_group_post_a_list_without_a_model_value(): void
    {
        $dom = $this->dom($this->render('<x-ispa::checkbox-group name="tags" look="chip"><p><x-ispa::checkbox value="a">A</x-ispa::checkbox></p><x-ispa::checkbox value="b">B</x-ispa::checkbox></x-ispa::checkbox-group><x-ispa::checkbox name="after" value="c" />'));
        $this->assertSame(['tags[]', 'tags[]', 'after'], array_map(fn (DOMElement $b) => $b->getAttribute('name'), iterator_to_array($dom->query('//input[@type="checkbox"]'))));
        $this->assertSame(2, $dom->query('//label[@data-part="chip"]')->length);
        // The name of a form item is not a group.
        $item = $this->dom($this->render('<x-ispa::form-item name="agree"><x-ispa::checkbox value="yes">Yes</x-ispa::checkbox></x-ispa::form-item>'));
        $this->assertSame('agree', $item->query('//input[@type="checkbox"]')->item(0)->getAttribute('name'));
    }

    public function test_loading_switch_keeps_the_focus_and_posts_its_value(): void
    {
        $dom = $this->dom($this->render('<x-ispa::switch name="notify" :model-value="true" :loading="true" />'));
        $button = $dom->query('//*[@role="switch"]')->item(0);
        $this->assertFalse($button->hasAttribute('disabled'));
        $this->assertSame(['true', 'true'], [$button->getAttribute('aria-busy'), $button->getAttribute('aria-disabled')]);
        $input = $dom->query('//input[@type="hidden"]')->item(0);
        $this->assertFalse($input->hasAttribute('disabled'));
        $this->assertSame('1', $input->getAttribute('value'));

        $both = $this->dom($this->render('<x-ispa::switch disabled :loading="true" />'))->query('//*[@role="switch"]')->item(0);
        $this->assertTrue($both->hasAttribute('disabled'));
    }

    public function test_switch_with_a_name_posts_its_value(): void
    {
        $state = function (string $attributes): array {
            $dom = $this->dom($this->render("<x-ispa::switch {$attributes} />"));
            $input = $dom->query('//input[@type="hidden"]')->item(0);

            return [$dom->query('//*[@role="switch"]')->item(0)->getAttribute('aria-checked'), $input?->getAttribute('name'), $input?->getAttribute('value')];
        };
        $this->assertSame(['true', 'notify', '1'], $state('name="notify" :model-value="true"'));
        $this->assertSame(['false', 'notify', '0'], $state('name="notify"'));
        // A database column gives 1 or "1".
        $this->assertSame(['true', 'notify', '1'], $state('name="notify" :model-value="1"'));
        $this->assertSame(['true', 'mode', 'dark'], $state('name="mode" model-value="dark" value-on="dark" value-off="light"'));
        $this->assertSame(['false', 'mode', 'light'], $state('name="mode" value-on="dark" value-off="light"'));
        // Without a name nothing is posted, and the value is compared with its type, as before.
        $this->assertSame(['false', null, null], $state(':model-value="1"'));

        $dom = $this->dom($this->render('<x-ispa::switch name="notify" disabled :model-value="true" />'));
        $this->assertTrue($dom->query('//input')->item(0)->hasAttribute('disabled'));
        $this->assertFalse($dom->query('//body/*')->item(0)->hasAttribute('name'));

        $this->flashOld(['notify' => '0']);
        $this->assertSame(['false', 'notify', '0'], $state('name="notify" :model-value="true"'));
        $this->flashOld(['email' => 'x']);
        $this->assertSame(['true', 'notify', '1'], $state('name="notify" :model-value="true"'));

        $this->withErrors('notify');
        $button = $this->dom($this->render('<x-ispa::switch name="notify" desc="By email" />'))->query('//*[@role="switch"]')->item(0);
        $this->assertSame('true', $button->getAttribute('aria-invalid'));
        $this->assertStringEndsWith('-desc '.Support::errorId('notify'), $button->getAttribute('aria-describedby'));
    }

    public function test_checkbox_group_posts_a_list_and_disables_options(): void
    {
        $days = self::DAYS;
        $dom = $this->dom($this->render("<x-ispa::checkbox-group name=\"days\" :model-value=\"['mon', 'wed']\" :options=\"{$days}\" />"));
        $boxes = iterator_to_array($dom->query('//input[@type="checkbox"]'));
        $this->assertSame(['mon', 'tue', 'wed'], array_map(fn (DOMElement $b) => $b->getAttribute('value'), $boxes));
        $this->assertSame([true, false, true], array_map(fn (DOMElement $b) => $b->hasAttribute('checked'), $boxes));
        $this->assertSame([false, false, true], array_map(fn (DOMElement $b) => $b->hasAttribute('disabled'), $boxes));
        $this->assertSame('group', $this->root($this->render("<x-ispa::checkbox-group name=\"days\" :options=\"{$days}\" />"))->getAttribute('role'));

        // Boxes in the slot take the group's name and list.
        $slot = $this->dom($this->render('<x-ispa::checkbox-group name="tags" :model-value="[\'a\']"><x-ispa::checkbox value="a">A</x-ispa::checkbox><x-ispa::checkbox value="b">B</x-ispa::checkbox></x-ispa::checkbox-group>'));
        $this->assertSame(['tags[]', 'tags[]'], array_map(fn (DOMElement $b) => $b->getAttribute('name'), iterator_to_array($slot->query('//input[@type="checkbox"]'))));
        $this->assertSame([true, false], array_map(fn (DOMElement $b) => $b->hasAttribute('checked'), iterator_to_array($slot->query('//input[@type="checkbox"]'))));
    }

    public function test_checkbox_group_chips_keep_native_boxes_and_max_reserves_a_live_row(): void
    {
        $dom = $this->dom($this->render('<x-ispa::checkbox-group look="chip" :max="2" name="topics" :model-value="[\'tips\']" :options="[\'news\', \'tips\', \'offers\']" />'));
        $root = $dom->query('//body/*')->item(0);
        $this->assertSame('chip', $root->getAttribute('data-look'));
        $this->assertSame(['max' => 2, 'text' => 'You can choose up to 2'], $this->groupConfig($root->getAttribute('x-data')));
        $chips = iterator_to_array($dom->query('//label[@data-part="chip"]'));
        $this->assertCount(3, $chips);
        $boxes = iterator_to_array($dom->query('//label[@data-part="chip"]/input[@type="checkbox"]'));
        $this->assertSame(['topics[]', 'topics[]', 'topics[]'], array_map(fn (DOMElement $b) => $b->getAttribute('name'), $boxes));
        $this->assertSame([false, true, false], array_map(fn (DOMElement $b) => $b->hasAttribute('checked'), $boxes));
        $this->assertStringContainsString('sr-only', $boxes[0]->getAttribute('class'));
        $this->assertSame(3, $dom->query('//label[@data-part="chip"]/svg[@data-part="tick"]')->length);
        $live = $dom->query('//p[@data-part="max"]')->item(0);
        $this->assertSame('polite', $live->getAttribute('aria-live'));
        $this->assertSame('', trim($live->textContent));

        // Without chips or a limit nothing of this is drawn.
        $plain = $this->dom($this->render('<x-ispa::checkbox-group name="t" :options="[\'a\']" />'));
        $this->assertSame(0, $plain->query('//label[@data-part="chip"]')->length);
        $this->assertSame(0, $plain->query('//p[@data-part="max"]')->length);
        $this->assertFalse($plain->query('//body/*')->item(0)->hasAttribute('x-data'));
    }

    /** The options object of `ispaCheckboxGroup(JSON.parse('...'))`, as the page script reads it. */
    private function groupConfig(string $attribute): array
    {
        $this->assertSame(1, preg_match("/^ispaCheckboxGroup\\(JSON\\.parse\\('(.*)'\\)\\)$/", $attribute, $m));

        return json_decode(json_decode('"'.$m[1].'"'), true);
    }

    public function test_checkbox_group_max_text_is_translated(): void
    {
        app()->setLocale('vi');
        $dom = $this->dom($this->render('<x-ispa::checkbox-group :max="3" name="t" :options="[\'a\']" />'));
        $this->assertSame(['max' => 3, 'text' => 'Chọn tối đa 3'], $this->groupConfig($dom->query('//body/*')->item(0)->getAttribute('x-data')));
    }

    public function test_radio_group_shares_one_name_and_one_choice(): void
    {
        $options = "[['label' => 'Draft', 'value' => 'draft'], ['label' => 'Review', 'value' => 'review', 'disabled' => true], ['label' => 'Published', 'value' => 'published']]";
        $dom = $this->dom($this->render("<x-ispa::radio-group name=\"status\" model-value=\"published\" :options=\"{$options}\" />"));
        $radios = iterator_to_array($dom->query('//input[@type="radio"]'));
        $this->assertSame(['status', 'status', 'status'], array_map(fn (DOMElement $r) => $r->getAttribute('name'), $radios));
        $this->assertSame([false, false, true], array_map(fn (DOMElement $r) => $r->hasAttribute('checked'), $radios));
        $this->assertSame([false, true, false], array_map(fn (DOMElement $r) => $r->hasAttribute('disabled'), $radios));
        $this->assertSame('radiogroup', $dom->query('//body/*')->item(0)->getAttribute('role'));

        // With no name a shared one is made up, so the arrow keys still move between the radios.
        $made = $this->dom($this->render("<x-ispa::radio-group :options=\"{$options}\" />"));
        $names = array_unique(array_map(fn (DOMElement $r) => $r->getAttribute('name'), iterator_to_array($made->query('//input'))));
        $this->assertCount(1, $names);
        $this->assertNotSame('', reset($names));

        // A group that is disabled disables every radio.
        $off = $this->dom($this->render('<x-ispa::radio-group model-value="a" disabled :options="[\'a\', \'b\']" />'));
        $this->assertSame(2, $off->query('//input[@disabled]')->length);
    }

    public function test_radio_group_cards_wrap_a_native_radio_with_description_and_extra(): void
    {
        $options = "[['label' => 'Starter', 'value' => 'starter', 'description' => 'For one site', 'extra' => '99.000đ'], ['label' => 'Pro', 'value' => 'pro'], ['label' => 'Agency', 'value' => 'agency', 'disabled' => true]]";
        $dom = $this->dom($this->render("<x-ispa::radio-group option-type=\"card\" :cols=\"3\" name=\"plan\" model-value=\"pro\" :options=\"{$options}\" />"));
        $root = $dom->query('//body/*')->item(0);
        $this->assertSame('radiogroup', $root->getAttribute('role'));
        $this->assertStringContainsString('--cols: 3', $root->getAttribute('style'));
        $this->assertStringContainsString('grid-cols-1', $root->getAttribute('class'));
        $cards = iterator_to_array($dom->query('//label[@data-part="card"]'));
        $this->assertCount(3, $cards);
        $radios = iterator_to_array($dom->query('//label[@data-part="card"]/input[@type="radio"]'));
        $this->assertSame([false, true, false], array_map(fn (DOMElement $r) => $r->hasAttribute('checked'), $radios));
        $this->assertSame([false, false, true], array_map(fn (DOMElement $r) => $r->hasAttribute('disabled'), $radios));
        $this->assertSame(['plan'], array_values(array_unique(array_map(fn (DOMElement $r) => $r->getAttribute('name'), $radios))));
        $this->assertSame('For one site', trim($dom->query('//span[@data-part="description"]')->item(0)->textContent));
        $this->assertSame('99.000đ', trim($dom->query('//span[@data-part="extra"]')->item(0)->textContent));
        $this->assertSame(1, $dom->query('//span[@data-part="extra"]')->length);

        // Fewer than one column is one column; plain options draw no cards.
        $one = $this->dom($this->render('<x-ispa::radio-group option-type="card" :cols="0" :options="[\'a\']" />'));
        $this->assertStringContainsString('--cols: 1', $one->query('//body/*')->item(0)->getAttribute('style'));
        $this->assertSame(0, $this->dom($this->render('<x-ispa::radio-group :options="[\'a\']" />'))->query('//label[@data-part="card"]')->length);
    }

    public function test_radio_buttons_are_segments_in_the_height_of_the_group_size(): void
    {
        $options = "[['label' => '7d', 'value' => 7], ['label' => '30d', 'value' => 30]]";
        $dom = $this->dom($this->render("<x-ispa::radio-group option-type=\"button\" size=\"lg\" name=\"range\" :model-value=\"30\" :options=\"{$options}\" />"));
        $labels = iterator_to_array($dom->query('//label[@data-part="button"]'));
        $this->assertCount(2, $labels);
        $this->assertStringContainsString('h-10', $labels[0]->getAttribute('class'));
        $this->assertStringContainsString('bg-surface text-primary-ink', $labels[1]->getAttribute('class'));
        $this->assertSame('range', $dom->query('//input[@value="30"]')->item(0)->getAttribute('name'));

        // The solid style fills the chosen segment.
        $solid = $this->dom($this->render('<x-ispa::radio-group button-style="solid" name="v" model-value="a"><x-ispa::radio-button value="a">A</x-ispa::radio-button></x-ispa::radio-group>'));
        $this->assertStringContainsString('bg-primary text-on-primary', $solid->query('//label[@data-part="button"]')->item(0)->getAttribute('class'));
    }

    public function test_rate_is_a_radio_group_of_stars(): void
    {
        $dom = $this->dom($this->render('<x-ispa::rate name="score" :model-value="3" />'));
        $this->assertSame('radiogroup', $dom->query('//body/*')->item(0)->getAttribute('role'));
        // One radio for each score from 0 to 5; the score is the checked one.
        $radios = iterator_to_array($dom->query('//input[@type="radio"]'));
        $this->assertSame(['0', '1', '2', '3', '4', '5'], array_map(fn (DOMElement $r) => $r->getAttribute('value'), $radios));
        $this->assertSame(['3'], array_values(array_map(fn (DOMElement $r) => $r->getAttribute('value'), array_filter($radios, fn (DOMElement $r) => $r->hasAttribute('checked')))));
        $this->assertSame('3 of 5 stars', $radios[3]->getAttribute('aria-label'));
        $this->assertSame(5, $dom->query('//label[@data-star]')->length);

        // Half stars: two radios a star.
        $half = $this->dom($this->render('<x-ispa::rate allow-half :count="3" :model-value="2.5" />'));
        $this->assertSame(['0', '0.5', '1', '1.5', '2', '2.5', '3'], array_map(fn (DOMElement $r) => $r->getAttribute('value'), iterator_to_array($half->query('//input'))));
        $this->assertSame('2.5 of 3 stars', $half->query('//input[@checked]')->item(0)->getAttribute('aria-label'));

        // Read only: an image that says the score, with no controls.
        $read = $this->dom($this->render('<x-ispa::rate :model-value="4.5" disabled allow-half />'));
        $img = $read->query('//*[@role="img"]')->item(0);
        $this->assertSame('4.5 of 5 stars', $img->getAttribute('aria-label'));
        $this->assertSame(0, $read->query('//input')->length);
        $this->assertSame(['full', 'full', 'full', 'full', 'half'], array_map(fn (DOMElement $s) => $s->getAttribute('data-fill'), iterator_to_array($read->query('//*[@data-star]'))));

        // Clearing waits for Alpine: a click on the chosen star chooses 0.
        $this->assertSame(0, $this->dom($this->render('<x-ispa::rate :allow-clear="false" />'))->query('//*[@x-data]')->length);
        $this->assertSame(1, $this->dom($this->render('<x-ispa::rate />'))->query('//*[@x-data]')->length);
    }

    public function test_slider_is_a_range_input_with_a_bubble(): void
    {
        $dom = $this->dom($this->render('<x-ispa::slider name="answer" :model-value="3" :min="1" :max="5" aria-label="Answer" />'));
        $input = $dom->query('//input[@name="answer"]')->item(0);
        $this->assertSame('range', $input->getAttribute('type'));
        $this->assertSame(['1', '5', '1', '3'], [$input->getAttribute('min'), $input->getAttribute('max'), $input->getAttribute('step'), $input->getAttribute('value')]);
        $this->assertSame('Answer', $input->getAttribute('aria-label'));
        // The rail is filled to the value: (3 - 1) / (5 - 1).
        $this->assertStringContainsString('--slider-pos: 50%', $dom->query('//body/*')->item(0)->getAttribute('style'));
        $this->assertSame('3', trim($dom->query('//*[@data-part="tooltip"]')->item(0)->textContent));
        $this->assertTrue($dom->query('//*[@data-part="tooltip"]')->item(0)->hasAttribute('hidden'));
        $this->assertStringContainsString('ispaSlider(', $dom->query('//body/*')->item(0)->getAttribute('x-data'));

        $off = $this->dom($this->render('<x-ispa::slider :model-value="70" disabled />'));
        $this->assertTrue($off->query('//input')->item(0)->hasAttribute('disabled'));
        // A value outside the range shows at the nearest end.
        $this->assertSame('100', $this->dom($this->render('<x-ispa::slider :model-value="900" />'))->query('//input')->item(0)->getAttribute('value'));
    }

    public function test_escapes_text_and_values(): void
    {
        $attack = '<script>alert(1)</script>"\'><img src=x onerror=alert(2)>';
        $cases = [
            '<x-ispa::input :value="$t" :placeholder="$t" :addon-before="$t" :addon-after="$t" :name="$t" />',
            '<x-ispa::textarea :value="$t" :placeholder="$t" />',
            '<x-ispa::checkbox :value="$t" :name="$t">{{ $t }}</x-ispa::checkbox>',
            '<x-ispa::checkbox-group :options="[[\'label\' => $t, \'value\' => $t]]" :model-value="[$t]" />',
            '<x-ispa::radio-group :options="[[\'label\' => $t, \'value\' => $t]]" :model-value="$t" :name="$t" />',
            '<x-ispa::radio-group option-type="button" :options="[[\'label\' => $t, \'value\' => $t]]" />',
        ];
        foreach ($cases as $blade) {
            $html = $this->render($blade, ['t' => $attack]);
            $this->assertStringNotContainsString('<script>alert(1)', $html, $blade);
            $this->assertStringNotContainsString('<img src=x', $html, $blade);
        }
    }

    public function test_model_and_listeners_go_where_the_events_are(): void
    {
        // Slider and input-number dispatch from the root, so x-model and x-on listeners go there; the rest goes to the input.
        foreach (['slider', 'input-number'] as $id) {
            $dom = $this->dom($this->render("<x-ispa::{$id} x-model=\"value\" x-on:change=\"seen = \$event.detail\" aria-label=\"Value\" data-testid=\"it\" />"));
            $root = $dom->query('//body/*')->item(0);
            $input = $dom->query('//input')->item(0);
            $this->assertTrue($root->hasAttribute('x-model'), "{$id}: x-model not on the root");
            $this->assertTrue($root->hasAttribute('x-on:change'), "{$id}: x-on:change not on the root");
            $this->assertFalse($input->hasAttribute('x-model'));
            $this->assertSame('Value', $input->getAttribute('aria-label'));
            $this->assertSame('it', $input->getAttribute('data-testid'));
        }
        // A text input keeps its own x-model: it is a native text field.
        $this->assertTrue($this->dom($this->render('<x-ispa::input x-model="name" />'))->query('//input')->item(0)->hasAttribute('x-model'));
    }

    public function test_search_fires_from_the_input_so_a_listener_on_the_tag_hears_it(): void
    {
        $dom = $this->dom($this->render('<x-ispa::input type="search" x-on:search="q = $event.detail" />'));
        $this->assertTrue($dom->query('//input')->item(0)->hasAttribute('x-on:search'));
        $this->assertStringContainsString('send($el, text)', $dom->query('//input')->item(0)->getAttribute('x-on:keydown.enter'));
        $this->assertStringContainsString('send($refs.input, text)', $dom->query('//*[@data-part="search"]')->item(0)->getAttribute('x-on:click'));
    }
}
