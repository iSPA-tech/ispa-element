<?php

namespace IspaTech\Element\Blade\Tests;

use InvalidArgumentException;

class MediaTest extends TestCase
{
    public function test_image_is_lazy_and_async_by_default_and_keeps_its_size(): void
    {
        $dom = $this->dom($this->render('<x-ispa::image src="/a.jpg" alt="A lake" :width="640" :height="360" />'));
        $img = $dom->query('//img')->item(0);

        $this->assertSame('lazy', $img->getAttribute('loading'));
        $this->assertSame('async', $img->getAttribute('decoding'));
        $this->assertFalse($img->hasAttribute('fetchpriority'));
        $this->assertSame('640', $img->getAttribute('width'));
        $this->assertSame('A lake', $img->getAttribute('alt'));
        $this->assertStringNotContainsString('opacity-0', $img->getAttribute('class'));
        $root = $this->root($this->render('<x-ispa::image src="/a.jpg" alt="" :width="640" :height="360" />'));
        $this->assertStringContainsString('aspect-ratio: 640 / 360', $root->getAttribute('style'));
        $this->assertSame('loading', $root->getAttribute('data-state'));
        $this->assertSame('ispaImage()', $root->getAttribute('x-data'));
    }

    public function test_image_priority_is_eager_with_high_fetch_priority_and_no_placeholder(): void
    {
        $dom = $this->dom($this->render('<x-ispa::image src="/hero.jpg" alt="Hero" ratio="16/9" priority />'));
        $img = $dom->query('//img')->item(0);

        $this->assertSame('eager', $img->getAttribute('loading'));
        $this->assertSame('high', $img->getAttribute('fetchpriority'));
        $this->assertSame(0, $dom->query('//*[@data-part="placeholder"]')->length);
    }

    public function test_image_ratio_wins_and_srcset_passes_through(): void
    {
        $html = $this->render('<x-ispa::image src="/a.jpg" alt="" ratio="4/3" srcset="/a-2x.jpg 2x" sizes="100vw" />');
        $dom = $this->dom($html);

        $this->assertStringContainsString('aspect-ratio: 4/3', $this->root($html)->getAttribute('style'));
        $this->assertSame('/a-2x.jpg 2x', $dom->query('//img')->item(0)->getAttribute('srcset'));
        $this->assertSame('100vw', $dom->query('//img')->item(0)->getAttribute('sizes'));
        $this->assertSame('', $dom->query('//img')->item(0)->getAttribute('width'));
    }

    public function test_image_without_a_size_is_a_developer_error(): void
    {
        // Laravel wraps what a view throws in a ViewException; the original is its previous exception.
        try {
            $this->render('<x-ispa::image src="/a.jpg" alt="" />');
            $this->fail('the view rendered without a size');
        } catch (\Throwable $e) {
            $original = $e;
            while ($original->getPrevious() !== null) {
                $original = $original->getPrevious();
            }
            $this->assertInstanceOf(InvalidArgumentException::class, $original);
            $this->assertStringContainsString('image needs width and height, or ratio', $original->getMessage());
        }
    }

    public function test_image_placeholders_and_fallback(): void
    {
        $none = $this->dom($this->render('<x-ispa::image src="/a.jpg" alt="" ratio="1/1" placeholder="none" />'));
        $this->assertSame(0, $none->query('//*[@data-part="placeholder"]')->length);

        $blur = $this->dom($this->render('<x-ispa::image src="/a.jpg" alt="" ratio="1/1" placeholder="blur" blur="data:image/gif;base64,R0lGOD" />'));
        $this->assertStringContainsString('data:image/gif;base64,R0lGOD', $blur->query('//*[@data-part="placeholder"]')->item(0)->getAttribute('style'));

        $skeleton = $this->dom($this->render('<x-ispa::image src="/a.jpg" alt="" ratio="1/1" />'));
        $this->assertStringContainsString('group-data-[state=loaded]:opacity-0', $skeleton->query('//*[@data-part="placeholder"]')->item(0)->getAttribute('class'));
        $fallback = $skeleton->query('//*[@data-part="fallback"]')->item(0);
        $this->assertTrue($fallback->hasAttribute('hidden'));
        $this->assertSame('', trim($fallback->textContent), 'a decorative picture says nothing');

        $custom = $this->dom($this->render('<x-ispa::image src="/a.jpg" alt="" ratio="1/1" fallback="Ảnh lỗi" />'));
        $this->assertSame('Ảnh lỗi', trim($custom->query('//*[@data-part="fallback"]')->item(0)->textContent));
    }

    public function test_image_writes_only_a_ratio_and_a_blur_data_uri_into_the_style(): void
    {
        $html = $this->render('<x-ispa::image src="/a.jpg" alt="" :width="640" :height="360" ratio="1/1; position: fixed" placeholder="blur" blur="/x.jpg\'); color: red" />');

        $this->assertStringContainsString('aspect-ratio: 640 / 360', $html);
        $this->assertStringNotContainsString('position: fixed', $html);
        $this->assertStringNotContainsString('background-image', $html);
    }

    public function test_image_fallback_of_a_decorative_picture_is_silent(): void
    {
        $fallback = $this->dom($this->render('<x-ispa::image src="/a.jpg" alt="" ratio="1/1" />'))->query('//*[@data-part="fallback"]')->item(0);

        $this->assertFalse($fallback->hasAttribute('role'));
        $this->assertSame('true', $fallback->getAttribute('aria-hidden'));
        $this->assertSame('', trim($fallback->textContent));
    }

    public function test_an_icon_with_a_label_is_a_picture_with_a_name(): void
    {
        $icon = $this->root($this->render('<x-ispa::icon path="M0 0h24v24H0z" :label="$label" />', ['label' => 'Paid & "sent"']));
        $this->assertSame('img', $icon->getAttribute('role'));
        $this->assertSame('Paid & "sent"', $icon->getAttribute('aria-label'));
        $this->assertFalse($icon->hasAttribute('aria-hidden'));
        $this->assertFalse($icon->hasAttribute('label'));

        $plain = $this->root($this->render('<x-ispa::icon path="M0 0h24v24H0z" />'));
        $this->assertSame('true', $plain->getAttribute('aria-hidden'));
        $this->assertFalse($plain->hasAttribute('role'));
    }
}
