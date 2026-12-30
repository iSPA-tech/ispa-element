<?php

namespace IspaTech\Element\Blade\Tests;

use Illuminate\Support\Facades\Route;
use Illuminate\Support\MessageBag;
use Illuminate\Support\ViewErrorBag;
use IspaTech\Element\Blade\Support;
use PHPUnit\Framework\Attributes\DataProvider;

/** Several forms with the same field names on one page: `form-key` and `error-bag`. The requests, the session and the redirects are Laravel's own. */
class ManyFormsTest extends TestCase
{
    protected function defineEnvironment($app): void
    {
        $app['config']->set('app.key', 'base64:'.base64_encode(str_repeat('k', 32)));
    }

    protected function defineRoutes($router): void
    {
        require __DIR__.'/Laravel/routes.php';
    }

    /** Send a form of the page as a browser does, with its hidden fields, and give the page that comes back. */
    private function send(string $label, array $input): \DOMXPath
    {
        $dom = $this->dom($this->get('/reviews')->assertOk()->getContent());
        $form = $dom->query('//form[@aria-label="'.$label.'"]')->item(0) ?? $dom->query('//form[@id="'.$label.'"]')->item(0);
        $hidden = [];
        foreach ($dom->query('.//input[@type="hidden"]', $form) as $field) {
            str_ends_with($name = $field->getAttribute('name'), '[]') ? $hidden[substr($name, 0, -2)][] = $field->getAttribute('value') : $hidden[$name] = $field->getAttribute('value');
        }

        return $this->dom($this->followingRedirects()->post($form->getAttribute('action'), $input + $hidden)->assertOk()->getContent());
    }

    private function reason(\DOMXPath $dom, string $label): \DOMElement
    {
        return $dom->query('//form[@aria-label="'.$label.'" or @id="'.$label.'"]//input[@name="reason"]')->item(0);
    }

    public function test_after_a_refused_request_only_its_form_shows_the_errors_and_the_old_input(): void
    {
        $dom = $this->send('Reject Second fridge', ['reason' => 'No']);

        $refused = $this->reason($dom, 'Reject Second fridge');
        $this->assertSame('No', $refused->getAttribute('value'));
        $this->assertSame('true', $refused->getAttribute('aria-invalid'));
        $message = $dom->query('//*[@id="'.$refused->getAttribute('aria-describedby').'"]');
        $this->assertSame(1, $message->length);
        $this->assertStringContainsString('at least 10', $message->item(0)->textContent);
        // No box was ticked: the group stays empty. The other rows keep theirs.
        $this->assertSame(0, $dom->query('//form[@aria-label="Reject Second fridge"]//input[@type="checkbox"][@checked]')->length);

        foreach (['Reject New oven' => 'Too expensive', 'Reject <b>Knives</b>' => 'We have enough', 'form-1' => 'Too expensive', 'form-2' => 'No room for it', 'form-3' => 'We have enough'] as $label => $reason) {
            $other = $this->reason($dom, $label);
            $this->assertSame($reason, $other->getAttribute('value'), $label);
            $this->assertFalse($other->hasAttribute('aria-invalid'), $label);
        }
        $this->assertSame(2, $dom->query('//form[not(@aria-label="Reject Second fridge")]//input[@type="checkbox"][@checked]')->length);
        $this->assertSame(1, $dom->query('//*[@role="alert"]')->length);
        $this->assertSame(1, $dom->query('//*[@data-part="summary"]')->length);
        $this->assertSame(0, $dom->query('//dialog[@open]')->length);
    }

    public function test_the_dialog_of_the_refused_form_is_open_and_names_its_opener(): void
    {
        $dom = $this->send('form-3', ['reason' => '']);
        $open = $dom->query('//dialog[@open]');
        $this->assertSame(1, $open->length);
        $this->assertSame('dialog-3', $open->item(0)->getAttribute('id'));
        $this->assertStringContainsString('"opener":"open-3"', $open->item(0)->getAttribute('x-data'));
        $this->assertSame('', $this->reason($dom, 'form-3')->getAttribute('value'));
        $this->assertSame('We have enough', $this->reason($dom, 'Reject <b>Knives</b>')->getAttribute('value'));
    }

    public function test_ids_are_unique_and_every_label_and_reference_finds_its_element(): void
    {
        $dom = $this->send('Reject New oven', ['reason' => 'No']);
        $ids = array_map(fn ($node) => $node->nodeValue, iterator_to_array($dom->query('//@id')));
        $this->assertSame(array_values(array_unique($ids)), array_values($ids));
        foreach ($dom->query('//@for | //@aria-describedby | //@aria-labelledby') as $reference) {
            foreach (explode(' ', $reference->nodeValue) as $id) {
                $this->assertContains($id, $ids);
            }
        }
    }

    public function test_after_a_request_that_passed_nothing_is_refilled(): void
    {
        $dom = $this->send('Reject New oven', ['reason' => 'A reason that is long enough']);
        $this->assertStringContainsString('Request 1 was rejected.', $dom->document->textContent);
        $this->assertSame('Too expensive', $this->reason($dom, 'Reject New oven')->getAttribute('value'));
        $this->assertSame(0, $dom->query('//*[@role="alert"]')->length - $dom->query('//*[contains(@class,"i-alert")][@role="alert"]')->length);
    }

    /** What the last request left in the session. */
    private function flash(array $input, array $errors = [], string $bag = 'default'): void
    {
        $session = app('session.store');
        $session->put('_old_input', $input);
        request()->setLaravelSession($session);
        view()->share('errors', (new ViewErrorBag)->put($bag, new MessageBag($errors)));
    }

    /** Every component that reads old input by itself or through the shared place: its tag, what was posted, and how the page shows it. */
    public static function controls(): array
    {
        return [
            'input' => ['<x-ispa::input name="f" value="own" />', 'sent', 'value="sent"', 'value="own"'],
            'textarea' => ['<x-ispa::textarea name="f" value="own" />', 'sent', '>sent</textarea>', '>own</textarea>'],
            'number' => ['<x-ispa::input-number name="f" :value="1" />', '7', 'value="7"', 'value="1"'],
            'color' => ['<x-ispa::color-input name="f" value="#111111" />', '#777777', 'value="#777777"', 'value="#111111"'],
            'auto-complete' => ['<x-ispa::auto-complete name="f" value="own" />', 'sent', 'value="sent"', 'value="own"'],
            'slider' => ['<x-ispa::slider name="f" :value="1" />', '7', 'value="7"', 'value="1"'],
            'switch' => ['<x-ispa::switch name="f" :model-value="false" />', '1', 'aria-checked="true"', 'aria-checked="false"'],
            'date' => ['<x-ispa::date-picker name="f" value="2026-01-01" />', '2026-07-07', '2026-07-07', '2026-01-01'],
            'time' => ['<x-ispa::time-picker name="f" value="01:00:00" />', '07:00:00', '07:00', '01:00'],
            'range' => ['<x-ispa::range-picker name="f" :value="[\'2026-01-01\', \'2026-01-02\']" />', ['2026-07-07', '2026-07-08'], '2026-07-08', '2026-01-02'],
            'radio group' => ['<x-ispa::radio-group name="f" model-value="own" :options="[\'own\', \'sent\']" />', 'sent', '/value="sent"[^>]* checked="/', '/value="own"[^>]* checked="/'],
            'radio' => ['<x-ispa::radio name="f" value="own" checked>x</x-ispa::radio><x-ispa::radio name="f" value="sent">y</x-ispa::radio>', 'sent', '/value="sent"[^>]* checked="/', '/value="own"[^>]* checked="/'],
            'radio button' => ['<x-ispa::radio-button name="f" value="own" model-value="own">x</x-ispa::radio-button><x-ispa::radio-button name="f" value="sent" model-value="own">y</x-ispa::radio-button>', 'sent', '/value="sent"[^>]* checked="/', '/value="own"[^>]* checked="/'],
            'checkbox group' => ['<x-ispa::checkbox-group name="f" :model-value="[\'own\']" :options="[\'own\', \'sent\']" />', ['sent'], '/value="sent"[^>]* checked="/', '/value="own"[^>]* checked="/'],
            'chip group' => ['<x-ispa::chip-group name="f" multiple :model-value="[\'own\']" :options="[[\'value\' => \'own\', \'label\' => \'Own\'], [\'value\' => \'sent\', \'label\' => \'Sent\']]" />', ['sent'], '/value="sent"[^>]* checked[ >]/', '/value="own"[^>]* checked[ >]/'],
            'rate' => ['<x-ispa::rate name="f" :value="1" />', '4', '/value="4"[^>]* checked/', '/value="1"[^>]* checked/'],
            'time range' => ['<x-ispa::time-range-picker name="f" :value="[\'01:00:00\', \'02:00:00\']" />', ['07:00:00', '08:00:00'], '08:00', '02:00'],
            'select' => ['<x-ispa::select name="f" value="own" :options="[[\'value\' => \'own\', \'label\' => \'Own\'], [\'value\' => \'sent\', \'label\' => \'Sent\']]" />', 'sent', '/value="sent"[^>]* selected/', '/value="own"[^>]* selected/'],
        ];
    }

    #[DataProvider('controls')]
    public function test_every_control_reads_the_old_input_and_the_errors_of_its_own_form_only(string $control, mixed $posted, string $sent, string $own): void
    {
        $has = fn (string $needle, string $html): bool => $needle[0] === '/' ? preg_match($needle, $html) === 1 : str_contains($html, $needle);
        $form = fn (string $key): string => $this->render("<x-ispa::form method=\"post\" form-key=\"{$key}\"><x-ispa::form-item name=\"f\" label=\"F\">{$control}</x-ispa::form-item></x-ispa::form>");
        $this->flash(['f' => $posted, '_ispa_fields' => ['f'], '_ispa_form' => 'b'], ['f' => ['Refused']]);

        $this->assertTrue($has($sent, $form('b')));
        $this->assertStringContainsString('Refused', $form('b'));
        $this->assertTrue($has($own, $form('a')));
        $this->assertFalse($has($sent, $form('a')));
        $this->assertStringNotContainsString('Refused', $form('a'));
        $this->assertStringNotContainsString('ispa-error', $form('a'));
    }

    public function test_a_select_of_several_values_that_another_form_emptied_keeps_its_own(): void
    {
        $form = fn (string $key): string => $this->render('<x-ispa::form method="post" :form-key="$key"><x-ispa::select name="f" mode="multiple" :value="[\'own\']" :options="[[\'value\' => \'own\', \'label\' => \'Own\']]" /></x-ispa::form>', ['key' => $key]);
        $this->flash(['_ispa_fields' => ['f'], '_ispa_form' => 'b']);
        $this->assertStringContainsString('name="f[]" value="own"', $form('a'));
        $this->assertStringNotContainsString('name="f[]" value="own"', $form('b'));
    }

    public function test_a_page_without_a_key_works_as_before_and_a_form_without_one_ignores_a_request_of_one_with(): void
    {
        $plain = '<x-ispa::form method="post"><x-ispa::form-item name="f"><x-ispa::input name="f" value="own" /></x-ispa::form-item></x-ispa::form>';
        $this->flash(['f' => 'sent'], ['f' => ['Refused']]);
        $html = $this->render($plain);
        $this->assertStringContainsString('value="sent"', $html);
        $this->assertStringContainsString('id="ispa-error-f"', $html);
        $this->assertStringNotContainsString('_ispa_form', $html);
        // The other way round: the form without a key was sent.
        $this->assertStringContainsString('value="own"', $this->render(str_replace('method="post"', 'method="post" form-key="a"', $plain)));

        $this->flash(['f' => 'sent', '_ispa_form' => 'a'], ['f' => ['Refused']]);
        $html = $this->render($plain);
        $this->assertStringContainsString('value="own"', $html);
        $this->assertStringNotContainsString('Refused', $html);
    }

    public function test_error_bag_names_the_bag_of_the_items_and_the_summary(): void
    {
        $form = fn (string $props): string => $this->render("<x-ispa::form method=\"post\" error-summary {$props}><x-ispa::form-item name=\"f\" label=\"F\"><x-ispa::input name=\"f\" /></x-ispa::form-item></x-ispa::form>");
        $this->flash(['f' => 'sent', '_ispa_form' => 'a'], ['f' => ['Refused']], 'login');
        $this->assertSame(2, substr_count($form('error-bag="login" form-key="a"'), 'Refused'));
        $this->assertStringNotContainsString('Refused', $form('form-key="a"'));
        $this->assertStringNotContainsString('Refused', $form('error-bag="login" form-key="b"'));
        // The bag alone keeps the errors apart and not the old input: Laravel has one list of that.
        $this->flash(['f' => 'sent'], ['f' => ['Refused']], 'login');
        $this->assertStringContainsString('value="sent"', $form('error-bag="register"'));
        $this->assertStringNotContainsString('Refused', $form('error-bag="register"'));
    }

    public function test_only_the_form_itself_sets_the_scope_and_not_a_component_with_a_prop_of_that_name(): void
    {
        $field = '<x-ispa::form-item name="f"><x-ispa::input name="f" value="own" /></x-ispa::form-item>';
        $this->flash(['f' => 'sent'], ['f' => ['Refused']]);
        foreach (['form-key="mine"', 'error-bag="login"'] as $prop) {
            $html = $this->render("<x-laravel::app-form {$prop}>{$field}</x-laravel::app-form>");
            $this->assertStringContainsString('value="sent"', $html, $prop);
            $this->assertStringContainsString('Refused', $html, $prop);
        }

        $this->flash(['f' => 'sent', '_ispa_form' => 'reject-7'], ['f' => ['Refused']]);
        $html = $this->render('<x-laravel::reject-form form-key="7" />');
        $this->assertStringContainsString('name="_ispa_form" value="reject-7"', $html);
        $this->assertStringContainsString('value="sent"', $html);
        $this->assertSame(2, substr_count($html, 'Refused'));
        $this->assertStringContainsString('value="own"', $this->render('<x-laravel::reject-form form-key="8" />'));
    }

    public function test_a_get_form_does_not_post_the_key_and_ignores_it(): void
    {
        $this->flash(['f' => 'sent'], ['f' => ['Refused']]);
        $html = $this->render('<x-ispa::form form-key="a" error-summary><x-ispa::form-item name="f" label="F"><x-ispa::input name="f" value="own" /></x-ispa::form-item></x-ispa::form>');
        $this->assertStringContainsString('value="sent"', $html);
        $this->assertSame(2, substr_count($html, 'Refused'));
    }

    public function test_no_form_was_refused_when_the_key_is_empty(): void
    {
        $this->flash([]);
        $this->assertFalse(Support::refused(''));
        $this->flash(['f' => 'sent']);
        $this->assertFalse(Support::refused(' '));
    }

    public function test_the_key_is_escaped_and_stays_out_of_a_get_form_and_a_posted_list_is_no_key(): void
    {
        $this->assertStringContainsString('name="_ispa_form" value="&quot;&gt;&lt;b&gt;"', $this->render('<x-ispa::form method="post" :form-key="$key">x</x-ispa::form>', ['key' => '"><b>']));
        $this->assertStringNotContainsString('_ispa_form', $this->render('<x-ispa::form form-key="a">x</x-ispa::form>'));
        $this->flash(['_ispa_form' => ['a']]);
        $this->assertFalse(Support::refused('a'));
        $this->flash(['_ispa_form' => '12']);
        $this->assertTrue(Support::refused(12));
    }
}
