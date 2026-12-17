<?php

namespace IspaTech\Element\Blade\Tests;

class ToggleButtonTest extends TestCase
{
    public function test_it_is_a_button_with_aria_pressed_and_a_constant_name(): void
    {
        $html = $this->render('<x-ispa::toggle-button label="Like" :count="12" />');
        $dom = $this->dom($html);
        $root = $this->root($html);

        $this->assertSame('button', $root->nodeName);
        $this->assertSame('button', $root->getAttribute('type'));
        $this->assertSame('false', $root->getAttribute('aria-pressed'));
        $this->assertFalse($root->hasAttribute('aria-busy'));
        $this->assertFalse($root->hasAttribute('disabled'));
        $this->assertSame('Like', trim($dom->query('//*[@data-part="label"]')->item(0)->textContent));
        $this->assertSame('12', trim($dom->query('//*[@data-part="count"]')->item(0)->textContent));
        $this->assertStringContainsString('tabular-nums', $dom->query('//*[@data-part="count"]')->item(0)->getAttribute('class'));
        $this->assertStringContainsString('ispaToggleButton(', $root->getAttribute('x-data'));
        $this->assertSame(6, $dom->query('//*[@data-part="burst"]')->length);
    }

    public function test_pressed_and_loading_are_written_into_the_markup_and_the_script_state(): void
    {
        $html = $this->render('<x-ispa::toggle-button label="Save" icon="bookmark" :pressed="true" :loading="true" />');
        $root = $this->root($html);

        $this->assertSame('true', $root->getAttribute('aria-pressed'));
        $this->assertSame('true', $root->getAttribute('aria-busy'));
        $this->assertFalse($root->hasAttribute('disabled'));
        $this->assertStringContainsString('\u0022pressed\u0022:true', $root->getAttribute('x-data'));
        $this->assertStringContainsString('\u0022loading\u0022:true', $root->getAttribute('x-data'));
    }

    public function test_no_count_means_no_count_part_and_an_unknown_icon_is_a_heart(): void
    {
        $heart = $this->dom($this->render('<x-ispa::toggle-button label="Like" />'));
        $this->assertSame(0, $heart->query('//*[@data-part="count"]')->length);
        $path = fn ($dom) => $dom->query('//*[@data-part="icon"]//path')->item(0)->getAttribute('d');
        $unknown = $this->dom($this->render('<x-ispa::toggle-button label="Like" icon="zz" />'));
        $star = $this->dom($this->render('<x-ispa::toggle-button label="Like" icon="star" />'));
        $this->assertSame($path($heart), $path($unknown));
        $this->assertNotSame($path($heart), $path($star));
    }

    public function test_the_heart_turns_red_when_pressed_and_other_icons_take_the_brand_colour(): void
    {
        $heart = $this->root($this->render('<x-ispa::toggle-button label="Like" />'));
        $star = $this->root($this->render('<x-ispa::toggle-button label="Like" icon="star" />'));
        $this->assertStringContainsString('aria-pressed:text-danger-ink', $heart->getAttribute('class'));
        $this->assertStringContainsString('aria-pressed:text-primary-ink', $star->getAttribute('class'));
    }
}
