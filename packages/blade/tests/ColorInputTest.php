<?php

namespace IspaTech\Element\Blade\Tests;

use Illuminate\Support\MessageBag;
use Illuminate\Support\ViewErrorBag;

class ColorInputTest extends TestCase
{
    private const PRESETS = ":presets=\"['#81300e', '#1d4ed8', '#15803d', 'blue', '#FFF']\"";

    private function withErrors(array $messages): void
    {
        view()->share('errors', (new ViewErrorBag)->put('default', new MessageBag($messages)));
    }

    private function text(\DOMXPath $dom, string $query): string
    {
        return trim((string) $dom->query($query)->item(0)?->textContent);
    }

    public function test_it_is_a_native_swatch_and_a_labelled_hex_box_that_posts_under_name(): void
    {
        $dom = $this->dom($this->render('<x-ispa::color-input value="#81300e" name="brand" />'));

        $swatch = $dom->query('//*[@data-part="swatch"]')->item(0);
        $this->assertSame('color', $swatch->getAttribute('type'));
        $this->assertSame('Choose a color', $swatch->getAttribute('aria-label'));
        $this->assertSame('#81300e', $swatch->getAttribute('value'));
        $this->assertFalse($swatch->hasAttribute('name'));
        $box = $dom->query('//*[@data-part="field"]//input')->item(0);
        $this->assertSame('brand', $box->getAttribute('name'));
        $this->assertSame('#81300e', $box->getAttribute('value'));
        $this->assertSame('Hex color code', $box->getAttribute('aria-label'));
        $this->assertSame('7', $box->getAttribute('maxlength'));
        $this->assertSame('off', $box->getAttribute('autocomplete'));
        $this->assertSame('false', $box->getAttribute('spellcheck'));
        $this->assertSame('#000000', $box->getAttribute('placeholder'));
        $this->assertSame(0, $dom->query('//*[@data-part="presets"]')->length);
        $this->assertSame(0, $dom->query('//*[@data-part="contrast"]')->length);
    }

    public function test_the_value_is_normalised_and_a_wrong_one_is_left_empty(): void
    {
        $box = fn (string $value) => $this->dom($this->render("<x-ispa::color-input value=\"{$value}\" />"))->query('//*[@data-part="field"]//input')->item(0)->getAttribute('value');

        $this->assertSame('#aabbcc', $box('#ABC'));
        $this->assertSame('#abcdef', $box(' #AbCdEf '));
        $this->assertSame('', $box('red'));
        $this->assertSame('#aabbcc', $this->dom($this->render('<x-ispa::color-input model-value="abc" />'))->query('//*[@data-part="field"]//input')->item(0)->getAttribute('value'));
    }

    public function test_presets_are_a_radio_group_of_the_valid_colours_with_one_checked_and_one_tab_stop(): void
    {
        $dom = $this->dom($this->render('<x-ispa::color-input value="#1d4ed8" '.self::PRESETS.' />'));

        $group = $dom->query('//*[@data-part="presets"]')->item(0);
        $this->assertSame('radiogroup', $group->getAttribute('role'));
        $this->assertSame('Preset colors', $group->getAttribute('aria-label'));
        $radios = iterator_to_array($dom->query('//*[@data-part="preset"]'));
        $this->assertSame(['#81300e', '#1d4ed8', '#15803d', '#ffffff'], array_map(fn ($r) => $r->getAttribute('aria-label'), $radios));
        $this->assertSame(['radio'], array_values(array_unique(array_map(fn ($r) => $r->getAttribute('role'), $radios))));
        $this->assertSame(['false:-1', 'true:0', 'false:-1', 'false:-1'], array_map(fn ($r) => $r->getAttribute('aria-checked').':'.$r->getAttribute('tabindex'), $radios));
        $this->assertSame('#1d4ed8', $radios[1]->getAttribute('data-hex'));
        $this->assertStringContainsString('background-color: #1d4ed8', $radios[1]->getAttribute('style'));
        // Every preset carries the check mark; only the checked one shows it.
        $this->assertSame(4, $dom->query('//*[@data-part="preset"]//svg')->length);
        $this->assertStringContainsString('text-white', $dom->query('//*[@data-part="preset"]//svg')->item(1)->getAttribute('class'));
    }

    public function test_with_nothing_picked_the_first_preset_is_the_tab_stop(): void
    {
        $dom = $this->dom($this->render('<x-ispa::color-input '.self::PRESETS.' />'));

        $this->assertSame(['0', '-1', '-1', '-1'], array_map(fn ($r) => $r->getAttribute('tabindex'), iterator_to_array($dom->query('//*[@data-part="preset"]'))));
    }

    public function test_the_contrast_line_is_written_with_text_and_a_pass_or_fail_marker(): void
    {
        $pass = $this->dom($this->render('<x-ispa::color-input value="#81300e" contrast-with="#ffffff" />'));
        $line = $pass->query('//*[@data-part="contrast"]')->item(0);
        $this->assertSame('polite', $line->getAttribute('aria-live'));
        $this->assertSame('true', $line->getAttribute('data-pass'));
        $this->assertSame('Contrast 8.89:1 · Passes AA', $this->text($pass, '//*[@data-part="contrast"]'));
        $this->assertStringContainsString($line->getAttribute('id'), $pass->query('//*[@data-part="field"]//input')->item(0)->getAttribute('aria-describedby'));

        $fail = $this->dom($this->render('<x-ispa::color-input value="#9ca3af" contrast-with="fff" />'));
        $this->assertSame('false', $fail->query('//*[@data-part="contrast"]')->item(0)->getAttribute('data-pass'));
        $this->assertSame('Contrast 2.54:1 · Fails AA', $this->text($fail, '//*[@data-part="contrast"]'));
    }

    public function test_the_contrast_line_is_empty_without_a_value_and_absent_without_a_valid_background(): void
    {
        $empty = $this->dom($this->render('<x-ispa::color-input contrast-with="#fff" />'));
        $this->assertSame('', $this->text($empty, '//*[@data-part="contrast"]'));
        $this->assertFalse($empty->query('//*[@data-part="contrast"]')->item(0)->hasAttribute('data-pass'));
        $this->assertSame(0, $this->dom($this->render('<x-ispa::color-input value="#000" contrast-with="blue" />'))->query('//*[@data-part="contrast"]')->length);
    }

    public function test_the_error_line_exists_empty_and_hidden_and_is_described_by_the_box(): void
    {
        $dom = $this->dom($this->render('<x-ispa::color-input value="#000" />'));
        $error = $dom->query('//*[@data-part="error"]')->item(0);

        $this->assertTrue($error->hasAttribute('hidden'));
        $this->assertSame('', trim($error->textContent));
        $this->assertStringContainsString($error->getAttribute('id'), $dom->query('//*[@data-part="field"]//input')->item(0)->getAttribute('aria-describedby'));
        $this->assertFalse($dom->query('//*[@data-part="field"]//input')->item(0)->hasAttribute('aria-invalid'));
    }

    public function test_a_status_error_or_a_validation_error_marks_the_box(): void
    {
        $status = $this->dom($this->render('<x-ispa::color-input status="error" />'));
        $this->assertStringContainsString('inset-ring-danger', $status->query('//*[@data-part="field"]')->item(0)->getAttribute('class'));
        $this->assertSame('true', $status->query('//*[@data-part="field"]//input')->item(0)->getAttribute('aria-invalid'));

        $this->withErrors(['brand' => ['Pick a color']]);
        $bag = $this->dom($this->render('<x-ispa::color-input name="brand" />'));
        $this->assertSame('true', $bag->query('//*[@data-part="field"]//input')->item(0)->getAttribute('aria-invalid'));
    }

    public function test_disabled_locks_every_control_and_size_sets_the_height(): void
    {
        $dom = $this->dom($this->render('<x-ispa::color-input value="#111111" :presets="[\'#111111\']" disabled size="md" />'));

        foreach (['//*[@data-part="swatch"]', '//*[@data-part="field"]//input', '//*[@data-part="preset"]'] as $query) {
            $this->assertTrue($dom->query($query)->item(0)->hasAttribute('disabled'), $query);
        }
        $this->assertStringContainsString('h-9', $dom->query('//*[@data-part="field"]')->item(0)->getAttribute('class'));
        $this->assertStringContainsString('size-9', $dom->query('//*[@data-part="swatch"]')->item(0)->getAttribute('class'));
        $this->assertStringContainsString('h-8', $this->dom($this->render('<x-ispa::color-input size="xl" />'))->query('//*[@data-part="field"]')->item(0)->getAttribute('class'));
    }

    public function test_alpine_gets_the_background_and_the_words_in_the_page_language(): void
    {
        $this->app->setLocale('vi');
        $html = $this->render('<x-ispa::color-input value="#81300e" contrast-with="#FFF" />');
        $dom = $this->dom($html);

        $this->assertStringContainsString('ispaColorInput(', $this->root($html)->getAttribute('x-data'));
        $this->assertStringContainsString('#ffffff', $this->root($html)->getAttribute('x-data'));
        $this->assertStringContainsString('Chưa đạt AA', html_entity_decode($this->root($html)->getAttribute('x-data')));
        $this->assertSame('Độ tương phản 8.89:1 · Đạt AA', $this->text($dom, '//*[@data-part="contrast"]'));
        $this->assertSame('Chọn màu', $dom->query('//*[@data-part="swatch"]')->item(0)->getAttribute('aria-label'));
    }
}
