<?php

namespace IspaTech\Element\Blade\Tests;

use IspaTech\Element\Blade\Support;
use Illuminate\Support\MessageBag;
use Illuminate\Support\ViewErrorBag;

class FormTest extends TestCase
{
    private function withErrors(array $messages): void
    {
        view()->share('errors', (new ViewErrorBag)->put('default', new MessageBag($messages)));
    }

    public function test_form_posts_with_csrf_and_method_spoofing(): void
    {
        $dom = $this->dom($this->render('<x-ispa::form action="/pages/3" method="put" enctype="multipart/form-data" novalidate class="max-w-xl">Body</x-ispa::form>'));
        $form = $dom->query('//form')->item(0);
        $this->assertSame('post', $form->getAttribute('method'));
        $this->assertSame('/pages/3', $form->getAttribute('action'));
        $this->assertSame('multipart/form-data', $form->getAttribute('enctype'));
        $this->assertTrue($form->hasAttribute('novalidate'));
        $this->assertStringContainsString('max-w-xl', $form->getAttribute('class'));
        $this->assertSame(1, $dom->query('//form/input[@type="hidden"][@name="_token"]')->length);
        $this->assertSame('PUT', $dom->query('//form/input[@name="_method"]')->item(0)->getAttribute('value'));
    }

    public function test_get_form_has_no_token_and_post_has_no_spoof(): void
    {
        $get = $this->dom($this->render('<x-ispa::form action="/search">x</x-ispa::form>'));
        $this->assertSame('get', $get->query('//form')->item(0)->getAttribute('method'));
        $this->assertSame(0, $get->query('//input')->length);
        $post = $this->dom($this->render('<x-ispa::form method="post">x</x-ispa::form>'));
        $this->assertSame(1, $post->query('//input[@name="_token"]')->length);
        $this->assertSame(0, $post->query('//input[@name="_method"]')->length);
    }

    public function test_form_disables_and_lays_out(): void
    {
        $dom = $this->dom($this->render('<x-ispa::form layout="inline" disabled>x</x-ispa::form>'));
        $this->assertStringContainsString('flex-wrap', $dom->query('//form')->item(0)->getAttribute('class'));
        $this->assertTrue($dom->query('//form/fieldset')->item(0)->hasAttribute('disabled'));
    }

    public function test_send_once_is_an_attribute_for_the_script_and_off_by_default(): void
    {
        $form = fn (string $props) => $this->dom($this->render("<x-ispa::form method=\"post\" {$props}>x</x-ispa::form>"))->query('//form')->item(0);
        $this->assertFalse($form('')->hasAttribute('data-send-once'));
        $this->assertFalse($form(':send-once="false"')->hasAttribute('data-send-once'));
        $this->assertTrue($form('send-once')->hasAttribute('data-send-once'));
        $this->assertSame('', $form('send-once')->getAttribute('data-send-once'));
        foreach (['false', '0', "'0'", 'null'] as $off) {
            $this->assertFalse($form(":send-once=\"{$off}\"")->hasAttribute('data-send-once'), $off);
        }
        // A flag from a database is a number: it is no time.
        foreach (['true', '1', "'1'"] as $on) {
            $this->assertSame('', $form(":send-once=\"{$on}\"")->getAttribute('data-send-once'), $on);
        }
        $this->assertSame('5000', $form('send-once="5000"')->getAttribute('data-send-once'));
    }

    private const SUMMARY_FORM = '<x-ispa::form method="post" error-summary>
        <x-ispa::form-item name="title" label="Title"><input name="title"></x-ispa::form-item>
        <x-ispa::form-item name="user[email]" label="Email"><input name="user[email]"></x-ispa::form-item>
        <x-ispa::form-item name="note" label="Note"><input name="note"></x-ispa::form-item>
    </x-ispa::form>';

    public function test_error_summary_is_off_without_the_option_and_without_errors(): void
    {
        $this->withErrors(['title' => ['Title is required']]);
        $this->assertSame(0, $this->dom($this->render(str_replace(' error-summary', '', self::SUMMARY_FORM)))->query('//*[@data-part="summary"]')->length);
        $this->withErrors([]);
        $this->assertSame(0, $this->dom($this->render(self::SUMMARY_FORM))->query('//*[@data-part="summary"]')->length);
    }

    public function test_error_summary_lists_each_field_in_the_bag_with_its_label_first_message_and_a_link(): void
    {
        $this->withErrors(['title' => ['Title is required', 'Second'], 'user.email' => ['Email is not valid']]);
        $dom = $this->dom($this->render(self::SUMMARY_FORM));
        $box = $dom->query('//form/*[@data-part="summary"]');
        $this->assertSame(1, $box->length);
        $this->assertSame('ispaFormSummary', $box->item(0)->getAttribute('x-data'));
        $heading = $dom->query('//*[@data-part="summary-title"]')->item(0);
        $this->assertSame('Please fix these fields', trim($heading->textContent));
        $this->assertSame('-1', $heading->getAttribute('tabindex'));
        $this->assertSame($heading->getAttribute('id'), $box->item(0)->getAttribute('aria-labelledby'));
        $items = $dom->query('//*[@data-part="summary"]//li');
        $this->assertSame(['Title: Title is required', 'Email: Email is not valid'], array_map(fn ($li) => trim(preg_replace('/\s+/', ' ', $li->textContent)), iterator_to_array($items)));
        $links = $dom->query('//a[@data-part="summary-link"]');
        $this->assertSame(['#title', '#user.email'], array_map(fn ($a) => $a->getAttribute('href'), iterator_to_array($links)));
        $this->assertSame(['title', 'user.email'], array_map(fn ($a) => $a->getAttribute('data-field'), iterator_to_array($links)));
        // The box comes before the fields.
        $this->assertSame('section', $dom->query('//form/*[not(self::input)]')->item(0)->tagName);
    }

    public function test_error_summary_escapes_labels_and_messages_and_forgets_items_of_the_previous_form(): void
    {
        $this->withErrors(['title' => ['<b>bad</b> & worse']]);
        $html = $this->render('<x-ispa::form error-summary><x-ispa::form-item name="title" label="A &amp; <i>B</i>"><input name="title"></x-ispa::form-item></x-ispa::form>');
        $this->assertStringContainsString('&lt;b&gt;bad&lt;/b&gt; &amp; worse', $html);
        $this->assertStringNotContainsString('<b>bad</b>', $html);
        // A second form on the page does not list the first form's items.
        $second = $this->dom($this->render('<x-ispa::form error-summary><x-ispa::form-item name="other" label="Other"><input name="other"></x-ispa::form-item></x-ispa::form>'));
        $this->assertSame(0, $second->query('//*[@data-part="summary"]')->length);
    }

    public function test_error_summary_heading_follows_the_application_language(): void
    {
        $this->app->setLocale('vi');
        $this->withErrors(['title' => ['Vui lòng nhập Tiêu đề']]);
        $dom = $this->dom($this->render(self::SUMMARY_FORM));
        $this->assertSame('Vui lòng sửa các mục sau', trim($dom->query('//*[@data-part="summary-title"]')->item(0)->textContent));
    }

    public function test_item_shows_the_error_bag_for_its_name(): void
    {
        $this->withErrors(['email' => ['Not an email', 'Second'], 'other' => ['Other']]);
        $dom = $this->dom($this->render('<x-ispa::form-item name="email" label="Email"><input name="email"></x-ispa::form-item>'));
        $alert = $dom->query('//*[@role="alert"]');
        $this->assertSame(1, $alert->length);
        $this->assertSame('Not an email', trim($alert->item(0)->textContent));
        $this->assertSame(Support::errorId('email'), $alert->item(0)->getAttribute('id'));
        $this->assertStringContainsString('text-danger', $dom->query('//*[@data-part="help"]')->item(0)->getAttribute('class'));
        $this->assertSame('error', $dom->query('//*[@data-status]')->item(0)->getAttribute('data-status'));
    }

    public function test_item_without_an_error_shows_no_message(): void
    {
        $this->withErrors(['other' => ['Other']]);
        $dom = $this->dom($this->render('<x-ispa::form-item name="email" label="Email"><input name="email"></x-ispa::form-item>'));
        $this->assertSame(0, $dom->query('//*[@role="alert"]')->length);
        $this->assertSame(0, $dom->query('//*[@data-part="help"]')->length);
    }

    public function test_nested_name_uses_the_dot_path(): void
    {
        $this->withErrors(['address.city' => ['Enter the city']]);
        $dom = $this->dom($this->render('<x-ispa::form-item name="address[city]" label="City"><input></x-ispa::form-item>'));
        $this->assertSame(Support::errorId('address[city]'), $dom->query('//*[@role="alert"]')->item(0)->getAttribute('id'));
    }

    public function test_help_replaces_the_message_and_status_prop_sets_the_tone(): void
    {
        $this->withErrors(['email' => ['Not an email']]);
        $dom = $this->dom($this->render('<x-ispa::form-item name="email" help="Use your work address" extra="Never shared"><input></x-ispa::form-item>'));
        $this->assertStringContainsString('Use your work address', $dom->query('//*[@data-part="help"]')->item(0)->textContent);
        $this->assertStringNotContainsString('Not an email', $dom->query('//body')->item(0)->textContent);
        $this->assertSame('Never shared', trim($dom->query('//*[@data-part="extra"]')->item(0)->textContent));
        $warn = $this->dom($this->render('<x-ispa::form-item validate-status="warning" help="Close to another"><input></x-ispa::form-item>'));
        $this->assertStringContainsString('text-warning', $warn->query('//*[@data-part="help"]')->item(0)->getAttribute('class'));
        $this->assertSame(0, $warn->query('//*[@role="alert"]')->length);
    }

    public function test_label_for_or_group_labelling(): void
    {
        $with = $this->dom($this->render('<x-ispa::form-item label="Email" html-for="email-field" required><input id="email-field"></x-ispa::form-item>'));
        $label = $with->query('//label')->item(0);
        $this->assertSame('email-field', $label->getAttribute('for'));
        $this->assertSame(1, $with->query('//label//*[@data-part="required"]')->length);
        $without = $this->dom($this->render('<x-ispa::form-item label="Email"><input></x-ispa::form-item>'));
        $this->assertSame(0, $without->query('//label')->length);
        $group = $without->query('//*[@role="group"]')->item(0);
        $this->assertSame($without->query('//*[@data-part="label"]')->item(0)->getAttribute('id'), $group->getAttribute('aria-labelledby'));
    }

    public function test_two_instances_have_distinct_ids(): void
    {
        $dom = $this->dom($this->render('<x-ispa::form-item label="A"><i>1</i></x-ispa::form-item><x-ispa::form-item label="B"><i>2</i></x-ispa::form-item>'));
        $ids = [];
        foreach ($dom->query('//*[@data-part="label"]') as $label) {
            $ids[] = $label->getAttribute('id');
        }
        $this->assertCount(2, array_unique($ids));
    }

    public function test_form_layout_reaches_the_items(): void
    {
        $vertical = $this->dom($this->render('<x-ispa::form layout="vertical"><x-ispa::form-item label="A"><i>1</i></x-ispa::form-item></x-ispa::form>'));
        $this->assertStringContainsString('flex-col', $vertical->query('//*[@data-part="row"]')->item(0)->getAttribute('class'));
        $this->assertSame(0, $vertical->query('//*[@data-part="label"]/span[text()=":"]')->length);
        $horizontal = $this->dom($this->render('<x-ispa::form :label-col="[\'span\' => 6]" :wrapper-col="[\'span\' => 14]"><x-ispa::form-item label="A"><i>1</i></x-ispa::form-item><x-ispa::form-item label="B" :label-col="[\'span\' => 4]"><i>2</i></x-ispa::form-item></x-ispa::form>'));
        $cols = $horizontal->query('//*[@data-part="label-col"]');
        $this->assertStringContainsString('flex:0 0 25%', $cols->item(0)->getAttribute('style'));
        $this->assertStringContainsString('flex:0 0 16.666', $cols->item(1)->getAttribute('style'));
        $this->assertStringContainsString('max-width:58.333', $horizontal->query('//*[@data-part="control"]')->item(0)->getAttribute('style'));
        $this->assertStringContainsString('flex-row', $horizontal->query('//*[@data-part="row"]')->item(0)->getAttribute('class'));
    }

    public function test_no_style_renders_only_the_control_and_attributes_merge(): void
    {
        $html = $this->render('<x-ispa::form-item no-style label="A"><input name="a"></x-ispa::form-item>');
        $this->assertSame('input', $this->root($html)->nodeName);
        $this->assertStringNotContainsString('data-part', $html);
        $item = $this->root($this->render('<x-ispa::form-item label="A" class="mb-2" data-testid="item"><i>1</i></x-ispa::form-item>'));
        $this->assertSame('item', $item->getAttribute('data-testid'));
        $this->assertStringContainsString('mb-2', $item->getAttribute('class'));
    }

    public function test_named_slots_fill_label_help_and_extra(): void
    {
        $dom = $this->dom($this->render('<x-ispa::form-item><x-slot:label><b>Name</b></x-slot:label><x-slot:help>Be kind</x-slot:help><x-slot:extra>Shown</x-slot:extra><i>1</i></x-ispa::form-item>'));
        $this->assertSame(1, $dom->query('//*[@data-part="label"]/b')->length);
        $this->assertSame('Be kind', trim($dom->query('//*[@data-part="help"]')->item(0)->textContent));
        $this->assertSame('Shown', trim($dom->query('//*[@data-part="extra"]')->item(0)->textContent));
    }

    public function test_the_markers_of_choice_controls_stay_out_of_a_get_form(): void
    {
        $controls = '<x-ispa::select mode="multiple" name="tags" :options="[\'a\', \'b\']" /><x-ispa::checkbox name="agree">Yes</x-ispa::checkbox>';
        $values = fn (string $html): array => array_map(fn ($el) => $el->getAttribute('value'), iterator_to_array($this->dom($html)->query('//form//input[@name="_ispa_fields[]"]')));
        $get = $this->render("<x-ispa::form>{$controls}</x-ispa::form>");
        $this->assertSame([], $values($get));
        $this->assertStringContainsString('name="agree"', $get);
        $this->assertSame(['tags', 'agree'], $values($this->render("<x-ispa::form method=\"post\">{$controls}</x-ispa::form>")));
    }

    public function test_an_item_names_its_field_and_its_label_points_at_a_switch(): void
    {
        $dom = $this->dom($this->render('<x-ispa::form-item name="user[notify]" label="Notify"><x-ispa::switch name="user[notify]" /></x-ispa::form-item>'));
        $this->assertSame('user.notify', $this->root($this->render('<x-ispa::form-item name="user[notify]"><i>1</i></x-ispa::form-item>'))->getAttribute('data-field'));
        $this->assertSame($dom->query('//*[@role="switch"]')->item(0)->getAttribute('id'), $dom->query('//label[@data-part="label"]')->item(0)->getAttribute('for'));
        // A switch with a name of its own keeps it; the item names the group around it.
        $named = $this->dom($this->render('<x-ispa::form-item name="n" label="Notify"><x-ispa::switch name="n" text-on="On" /></x-ispa::form-item>'));
        $this->assertSame(1, $named->query('//*[@role="group"][@aria-labelledby]')->length);
    }

    /** Contract form-item.md: in Blade the item only draws the star, and no group or box gets `aria-required`. */
    public function test_a_required_item_draws_the_star_and_adds_no_aria_required(): void
    {
        $html = $this->render(<<<'BLADE'
        <x-ispa::form-item label="One" name="one" required><x-ispa::radio-group name="one" :options="['a', 'b']" /></x-ispa::form-item>
        <x-ispa::form-item label="Many" name="many" required><x-ispa::checkbox-group name="many" :options="['a', 'b']" /></x-ispa::form-item>
        <x-ispa::form-item label="Chips" name="chips" required><x-ispa::chip-group name="chips" label="Chips" :multiple="true" :options="[['value' => 'a', 'label' => 'A']]" /></x-ispa::form-item>
        BLADE);
        $this->assertStringNotContainsString('aria-required', $html);
        $this->assertSame(3, $this->dom($html)->query('//*[@data-part="required"]')->length);
    }

    public function test_the_help_slot_keeps_its_markup_and_a_text_is_escaped(): void
    {
        $slot = $this->render('<x-ispa::form-item label="Boat"><x-ispa::input name="boat" /><x-slot:help><span id="boat-error">Booked &amp; gone</span></x-slot:help></x-ispa::form-item>');
        $this->assertSame('Booked & gone', $this->dom($slot)->query('//*[@data-part="help"]//span[@id="boat-error"]')->item(0)?->textContent);

        $text = $this->render('<x-ispa::form-item label="Boat" help="<b>Booked</b>"><x-ispa::input name="boat" /></x-ispa::form-item>');
        $this->assertStringContainsString('&lt;b&gt;Booked&lt;/b&gt;', $text);

        $empty = $this->render('<x-ispa::form-item label="Boat"><x-ispa::input name="boat" /><x-slot:help></x-slot:help></x-ispa::form-item>');
        $this->assertStringNotContainsString('data-part="help"', $empty);
    }
}
