<?php

namespace IspaTech\Element\Blade\Tests;

class ChipGroupTest extends TestCase
{
    private const OPTIONS = ":options=\"[['value' => 'a', 'label' => 'Churches', 'count' => 12], ['value' => 'b', 'label' => 'Shrines'], ['value' => 'c', 'label' => 'Chapels', 'disabled' => true]]\"";

    public function test_it_is_a_fieldset_with_a_legend_and_radios_named_by_name(): void
    {
        $html = $this->render('<x-ispa::chip-group label="Type" name="type" value="b" '.self::OPTIONS.' />');
        $dom = $this->dom($html);

        $this->assertSame('fieldset', $this->root($html)->nodeName);
        $this->assertSame('Type', trim($dom->query('//legend')->item(0)->textContent));
        $inputs = $dom->query('//label/input');
        $this->assertSame(3, $inputs->length);
        foreach ($inputs as $input) {
            $this->assertSame('radio', $input->getAttribute('type'));
            $this->assertSame('type', $input->getAttribute('name'));
        }
        $this->assertFalse($inputs->item(0)->hasAttribute('checked'));
        $this->assertTrue($inputs->item(1)->hasAttribute('checked'));
        $this->assertTrue($inputs->item(2)->hasAttribute('disabled'));
        $this->assertSame('(12)', trim($dom->query('//*[@data-part="count"]')->item(0)->textContent));
        $this->assertSame(3, $dom->query('//*[@data-part="tick"]')->length);
    }

    public function test_multiple_mode_posts_a_list_and_checks_every_chosen_value(): void
    {
        $html = $this->render('<x-ispa::chip-group label="Type" name="type" :multiple="true" :value="[\'a\', \'b\']" '.self::OPTIONS.' />');
        $inputs = $this->dom($html)->query('//label/input');

        foreach ($inputs as $input) {
            $this->assertSame('checkbox', $input->getAttribute('type'));
            $this->assertSame('type[]', $input->getAttribute('name'));
        }
        $this->assertTrue($inputs->item(0)->hasAttribute('checked'));
        $this->assertTrue($inputs->item(1)->hasAttribute('checked'));
        $this->assertFalse($inputs->item(2)->hasAttribute('checked'));
    }

    public function test_model_value_is_the_long_form_of_value(): void
    {
        $inputs = $this->dom($this->render('<x-ispa::chip-group label="Type" name="type" model-value="b" '.self::OPTIONS.' />'))->query('//label/input');
        $this->assertTrue($inputs->item(1)->hasAttribute('checked'));
        $this->assertFalse($inputs->item(0)->hasAttribute('checked'));
    }

    public function test_hide_label_wrap_size_and_auto_submit(): void
    {
        $plain = $this->dom($this->render('<x-ispa::chip-group label="Type" '.self::OPTIONS.' />'));
        $this->assertStringNotContainsString('sr-only', $plain->query('//legend')->item(0)->getAttribute('class'));
        $this->assertStringContainsString('flex-wrap', $plain->query('//*[@data-part="list"]')->item(0)->getAttribute('class'));
        $this->assertStringContainsString('min-h-11', $plain->query('//*[@data-part="face"]')->item(0)->getAttribute('class'));
        $this->assertFalse($this->root($this->render('<x-ispa::chip-group label="Type" '.self::OPTIONS.' />'))->hasAttribute('x-on:change'));

        $html = $this->render('<x-ispa::chip-group label="Type" :hide-label="true" :wrap="false" size="sm" :auto-submit="true" '.self::OPTIONS.' />');
        $dom = $this->dom($html);
        $this->assertStringContainsString('sr-only', $dom->query('//legend')->item(0)->getAttribute('class'));
        $this->assertStringContainsString('overflow-x-auto', $dom->query('//*[@data-part="list"]')->item(0)->getAttribute('class'));
        $this->assertStringContainsString('min-h-9', $dom->query('//*[@data-part="face"]')->item(0)->getAttribute('class'));
        $this->assertStringContainsString('py-1', $dom->query('//*[@data-part="chip"]')->item(0)->getAttribute('class'));
        $this->assertStringContainsString('requestSubmit', $this->root($html)->getAttribute('x-on:change'));
    }

    public function test_the_error_of_the_name_describes_the_group(): void
    {
        view()->share('errors', (new \Illuminate\Support\ViewErrorBag)->put('default', new \Illuminate\Support\MessageBag(['type' => ['Choose one.']])));
        $root = $this->root($this->render('<x-ispa::chip-group label="Type" name="type" aria-describedby="hint" '.self::OPTIONS.' />'));
        $this->assertSame('hint '.\IspaTech\Element\Blade\Support::errorId('type'), $root->getAttribute('aria-describedby'));
    }
}
