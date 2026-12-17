<?php

namespace IspaTech\Element\Blade\Tests;

class AppDownloadTest extends TestCase
{
    private const IOS = 'https://apps.apple.com/app/id1';

    private const ANDROID = 'https://play.google.com/store/apps/details?id=vn.app';

    public function test_it_renders_both_links_with_the_same_neutral_look_and_size(): void
    {
        $html = $this->render('<x-ispa::app-download ios="'.self::IOS.'" android="'.self::ANDROID.'" />');
        $dom = $this->dom($html);
        $links = $dom->query('//a');

        $this->assertSame(2, $links->length);
        $this->assertSame(self::IOS, $links->item(0)->getAttribute('href'));
        $this->assertSame(self::ANDROID, $links->item(1)->getAttribute('href'));
        $this->assertSame('Download on the App Store', trim($links->item(0)->textContent));
        $this->assertSame('Get it on Google Play', trim($links->item(1)->textContent));
        foreach ($links as $link) {
            $this->assertStringContainsString('bg-surface', $link->getAttribute('class'));
            $this->assertStringContainsString('min-h-12', $link->getAttribute('class'));
        }
        // The server markup has no platform: both links start neutral.
        $this->assertFalse($this->root($html)->hasAttribute('data-platform'));
        $this->assertSame('ispaAppDownload', $this->root($html)->getAttribute('x-data'));
        $this->assertStringContainsString('group-data-[platform=ios]/app:bg-primary', $links->item(0)->getAttribute('class'));
        $this->assertStringContainsString('group-data-[platform=android]/app:bg-primary', $links->item(1)->getAttribute('class'));
        $this->assertSame('Download the app', $dom->query('//*[@role="group"]')->item(0)->getAttribute('aria-label'));
    }

    public function test_an_empty_address_renders_no_link_and_the_app_name_names_the_links(): void
    {
        $dom = $this->dom($this->render('<x-ispa::app-download ios="'.self::IOS.'" app-name="Sổ Tay Công Giáo" />'));

        $this->assertSame(1, $dom->query('//a')->length);
        $this->assertSame('Download on the App Store, Sổ Tay Công Giáo', $dom->query('//a')->item(0)->getAttribute('aria-label'));
        $this->assertSame('Download Sổ Tay Công Giáo', $dom->query('//*[@role="group"]')->item(0)->getAttribute('aria-label'));
    }

    public function test_a_badge_slot_replaces_the_text_inside_the_same_link(): void
    {
        $dom = $this->dom($this->render('<x-ispa::app-download ios="'.self::IOS.'"><x-slot:ios-badge><img src="/badge.svg" alt=""></x-slot:ios-badge></x-ispa::app-download>'));
        $link = $dom->query('//a')->item(0);

        $this->assertSame(self::IOS, $link->getAttribute('href'));
        $this->assertSame(1, $dom->query('//a/img')->length);
        $this->assertStringNotContainsString('Download on the App Store', $link->textContent);
        $this->assertFalse($link->hasAttribute('aria-label'));
    }

    public function test_the_qr_block_is_css_only_and_needs_an_address(): void
    {
        $this->assertSame(0, $this->dom($this->render('<x-ispa::app-download ios="'.self::IOS.'" />'))->query('//*[@data-part="qr"]')->length);
        $dom = $this->dom($this->render('<x-ispa::app-download ios="'.self::IOS.'" qr="https://example.com/app" />'));
        $block = $dom->query('//*[@data-part="qr"]')->item(0);

        $this->assertStringContainsString('hidden', $block->getAttribute('class'));
        $this->assertStringContainsString('md:flex', $block->getAttribute('class'));
        $this->assertSame('Scan with your phone to download', trim($dom->query('//*[@data-part="caption"]')->item(0)->textContent));
        $this->assertStringContainsString('ispaQrCode(', $dom->query('//*[contains(@class,"i-qr-code")]')->item(0)->getAttribute('x-data'));
    }

    public function test_sizes_keep_every_link_at_44px_or_more(): void
    {
        foreach (['sm' => 'min-h-11', 'base' => 'min-h-12', 'lg' => 'min-h-14'] as $size => $class) {
            $link = $this->dom($this->render('<x-ispa::app-download ios="'.self::IOS.'" size="'.$size.'" />'))->query('//a')->item(0);
            $this->assertStringContainsString($class, $link->getAttribute('class'));
        }
    }
}
