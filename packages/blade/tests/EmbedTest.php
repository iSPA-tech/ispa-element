<?php

namespace IspaTech\Element\Blade\Tests;

use IspaTech\Element\Blade\Embed;
use PHPUnit\Framework\Attributes\DataProvider;

class EmbedTest extends TestCase
{
    private const ID = 'dQw4w9WgXcQ';

    /** The same table as `packages/core/test/embed.test.ts`: both readers must agree, and `video_embed()` of the CMS is a subset. */
    public static function youtubeForms(): array
    {
        $id = self::ID;

        return array_map(fn ($a) => [$a], [
            "https://www.youtube.com/watch?v={$id}",
            "https://www.youtube.com/watch?feature=share&v={$id}&t=42s&list=PL1",
            "https://youtube.com/watch?v={$id}",
            "https://m.youtube.com/watch?v={$id}",
            "https://music.youtube.com/watch?v={$id}",
            "https://youtu.be/{$id}",
            "https://youtu.be/{$id}?si=abc123&t=9",
            "https://www.youtube.com/live/{$id}",
            "https://www.youtube.com/live/{$id}?feature=share",
            "https://www.youtube.com/shorts/{$id}",
            "https://www.youtube.com/embed/{$id}",
            "https://www.youtube.com/embed/{$id}?rel=0&start=10",
            "https://www.youtube-nocookie.com/embed/{$id}?autoplay=1",
            "http://www.youtube.com/watch?v={$id}",
            "  https://youtu.be/{$id}  ",
            "https://WWW.YOUTUBE.COM/watch?v={$id}",
        ]);
    }

    #[DataProvider('youtubeForms')]
    public function test_reads_every_youtube_address_form(string $address): void
    {
        $this->assertSame(['provider' => 'youtube', 'id' => self::ID, 'src' => 'https://www.youtube-nocookie.com/embed/'.self::ID.'?autoplay=1'], Embed::parse($address));
    }

    public function test_reads_vimeo_maps_other_pages_and_refuses_the_rest(): void
    {
        $this->assertSame(['provider' => 'other', 'id' => '76979871', 'src' => 'https://player.vimeo.com/video/76979871'], Embed::parse('https://vimeo.com/76979871'));
        $this->assertSame('https://player.vimeo.com/video/76979871', Embed::parse('https://vimeo.com/channels/staffpicks/76979871')['src']);
        $this->assertSame('https://player.vimeo.com/video/76979871', Embed::parse('https://player.vimeo.com/video/76979871?h=abc')['src']);

        foreach (['https://www.google.com/maps/embed?pb=!1m18!1m12', 'https://www.google.com/maps/embed/v1/place?key=K&q=Ha+Noi', 'https://maps.google.com/maps?q=Hue&output=embed'] as $map) {
            $this->assertSame(['provider' => 'map', 'src' => $map], Embed::parse($map));
        }
        $this->assertSame('other', Embed::parse('https://www.google.com/maps/place/Hue')['provider']);
        $this->assertSame(['provider' => 'other', 'src' => 'https://example.com/widget?a=1&b=2'], Embed::parse('https://example.com/widget?a=1&b=2'));

        $nothing = ['provider' => 'other', 'src' => ''];
        foreach (['https://www.youtube.com/', 'https://www.youtube.com/@channel', 'https://www.youtube.com/watch', 'https://www.youtube.com/watch?v=', 'https://www.youtube.com/playlist?list=PL1', 'https://youtu.be/', 'https://vimeo.com/',
            'http://example.com/page', 'javascript:alert(1)', 'data:text/html,<p>x</p>', 'ftp://example.com/a', '//example.com/a', '/relative/page', 'not an address', ''] as $address) {
            $this->assertSame($nothing, Embed::parse($address), $address);
        }
        $this->assertSame('other', Embed::parse('https://notyoutube.com/watch?v='.self::ID)['provider']);
        $this->assertSame('other', Embed::parse('https://youtube.com.evil.example/watch?v='.self::ID)['provider']);
    }

    public function test_frame_address_poster_and_map_link(): void
    {
        $video = Embed::parse('https://youtu.be/'.self::ID);
        $this->assertSame('https://www.youtube-nocookie.com/embed/'.self::ID.'?autoplay=1', Embed::frameSrc($video, true));
        $this->assertSame('https://www.youtube-nocookie.com/embed/'.self::ID, Embed::frameSrc($video, false));
        $vimeo = Embed::parse('https://vimeo.com/76979871');
        $this->assertSame('https://player.vimeo.com/video/76979871?autoplay=1', Embed::frameSrc($vimeo, true));
        $this->assertSame('https://i.ytimg.com/vi/'.self::ID.'/hqdefault.jpg', Embed::poster(self::ID));
        $this->assertSame('https://www.google.com/maps/search/?api=1&query=%C4%90%C3%A0o%20t%E1%BA%A1o%20Hu%E1%BA%BF', Embed::mapLink('https://www.google.com/maps/embed/v1/place?key=K&q=Đào+tạo+Huế'));
        $this->assertSame('', Embed::mapLink('https://www.google.com/maps/embed?pb=!1m18'));
    }

    public function test_video_shows_a_poster_and_a_link_first_and_no_frame(): void
    {
        $html = $this->render('<x-ispa::embed src="https://youtu.be/dQw4w9WgXcQ?si=abc" title="Welcome film" />');
        $dom = $this->dom($html);
        $this->assertStringContainsString('ispaEmbed()', $this->root($html)->getAttribute('x-data'));
        $this->assertSame(0, $dom->query('//iframe')->length);
        $facade = $dom->query('//*[@data-part="facade"]')->item(0);
        $this->assertSame('a', $facade->tagName);
        $this->assertSame('https://youtu.be/dQw4w9WgXcQ?si=abc', $facade->getAttribute('href'));
        $this->assertSame('Play video: Welcome film', trim($dom->query('//*[@data-part="label"]')->item(0)->textContent));
        $this->assertSame('https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg', $dom->query('//*[@data-part="poster"]')->item(0)->getAttribute('src'));
        $this->assertSame('', $dom->query('//*[@data-part="poster"]')->item(0)->getAttribute('alt'));
        $this->assertStringContainsString('data-frame-src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1"', $html);
        $this->assertStringContainsString('data-title="Welcome film"', $html);
        $this->assertStringContainsString('aspect-video', $dom->query('//*[@data-part="box"]')->item(0)->getAttribute('class'));
    }

    public function test_without_a_facade_the_frame_is_written_at_once_lazy_and_titled(): void
    {
        $html = $this->render('<x-ispa::embed src="https://example.com/widget" title="Widget" />');
        $dom = $this->dom($html);
        $frame = $dom->query('//iframe')->item(0);
        $this->assertSame('https://example.com/widget', $frame->getAttribute('src'));
        $this->assertSame('Widget', $frame->getAttribute('title'));
        $this->assertSame('lazy', $frame->getAttribute('loading'));
        $this->assertSame('strict-origin-when-cross-origin', $frame->getAttribute('referrerpolicy'));
        $this->assertTrue($frame->hasAttribute('allowfullscreen'));
        $this->assertSame('', $this->root($html)->getAttribute('x-data'));

        $video = $this->dom($this->render('<x-ispa::embed src="https://youtu.be/dQw4w9WgXcQ" title="Film" :facade="false" />'));
        $this->assertSame('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ', $video->query('//iframe')->item(0)->getAttribute('src'));
    }

    public function test_a_frame_without_a_title_is_named_by_the_provider_string(): void
    {
        $name = fn (string $src) => $this->dom($this->render("<x-ispa::embed src=\"{$src}\" :facade=\"false\" />"))->query('//iframe')->item(0)->getAttribute('title');
        $this->assertSame('Video', $name('https://youtu.be/dQw4w9WgXcQ'));
        $this->assertSame('Map', $name('https://www.google.com/maps/embed?pb=1'));
        $this->assertSame('Embedded content', $name('https://example.com/a'));

        $this->app->setLocale('vi');
        $this->assertSame('Bản đồ', $name('https://www.google.com/maps/embed?pb=1'));
    }

    public function test_map_has_a_neutral_panel_a_show_map_button_and_a_link_from_q(): void
    {
        $dom = $this->dom($this->render('<x-ispa::embed src="https://www.google.com/maps/embed/v1/place?key=K&q=Hue+Citadel" title="Our campus" />'));
        $this->assertSame(0, $dom->query('//*[@data-part="poster"]')->length);
        $this->assertSame('Show map: Our campus', trim($dom->query('//*[@data-part="label"]')->item(0)->textContent));
        $link = $dom->query('//*[@data-part="map-link"]')->item(0);
        $this->assertSame('Open in Google Maps', trim($link->textContent));
        $this->assertSame('https://www.google.com/maps/search/?api=1&query=Hue%20Citadel', $link->getAttribute('href'));
        $this->assertSame('noopener noreferrer', $link->getAttribute('rel'));

        $none = $this->dom($this->render('<x-ispa::embed src="https://www.google.com/maps/embed?pb=1" title="Map" />'));
        $this->assertSame(0, $none->query('//*[@data-part="map-link"]')->length);
    }

    public function test_ratio_auto_takes_the_height_and_other_ratios_pick_a_class(): void
    {
        $box = fn (string $attributes) => $this->dom($this->render("<x-ispa::embed src=\"https://www.google.com/maps/embed?pb=1\" title=\"Map\" {$attributes} />"))->query('//*[@data-part="box"]')->item(0);
        $auto = $box('ratio="auto" :height="420"');
        $this->assertStringContainsString('--embed-height: 420px', $auto->getAttribute('style'));
        $this->assertStringContainsString('h-(--embed-height)', $auto->getAttribute('class'));
        $this->assertStringContainsString('aspect-4/3', $box('ratio="4/3"')->getAttribute('class'));
        $this->assertStringContainsString('aspect-square', $box('ratio="1/1"')->getAttribute('class'));
    }

    public function test_vimeo_is_a_video_with_a_facade_and_no_poster(): void
    {
        $dom = $this->dom($this->render('<x-ispa::embed src="https://vimeo.com/76979871" title="Tour" />'));
        $this->assertSame(0, $dom->query('//iframe')->length);
        $this->assertSame('Play video: Tour', trim($dom->query('//*[@data-part="label"]')->item(0)->textContent));
        $this->assertSame(0, $dom->query('//*[@data-part="poster"]')->length);
    }

    public function test_a_bad_address_renders_nothing_and_a_poster_and_text_are_escaped(): void
    {
        foreach (['javascript:alert(1)', 'http://example.com/a', 'not an address', ''] as $src) {
            $this->assertSame('', $this->render('<x-ispa::embed :src="$s" title="x" />', ['s' => $src]), $src);
        }
        $attack = '"><img src=x onerror=alert(1)>';
        $html = $this->render('<x-ispa::embed src="https://youtu.be/dQw4w9WgXcQ" :title="$t" :poster="$t" />', ['t' => $attack]);
        $this->assertSame(0, $this->dom($html)->query('//*[@onerror]')->length);
    }

    public function test_refuses_an_address_the_two_readers_would_split_differently(): void
    {
        foreach (['https://www.youtube.com\\@evil.example/watch?v=abcdefgh', "https://exa\tmple.com/", 'https://exa mple.com/'] as $address) {
            $this->assertSame(['provider' => 'other', 'src' => ''], Embed::parse($address), $address);
        }
        $this->assertSame('map', Embed::parse('https://www.google.com/maps?q=Ha Noi&output=embed')['provider']);
    }

    public function test_a_vimeo_frame_may_autoplay(): void
    {
        $this->assertStringContainsString('data-allow="autoplay;', $this->render('<x-ispa::embed src="https://vimeo.com/76979871" title="Film" />'));
    }

    public function test_without_youtube_poster_nothing_is_asked_of_google_before_the_click(): void
    {
        $html = $this->render('<x-ispa::embed src="https://youtu.be/dQw4w9WgXcQ" title="Welcome film" :youtube-poster="false" />');
        $this->assertStringNotContainsString('ytimg.com', $html);
        $this->assertSame(0, $this->dom($html)->query('//*[@data-part="poster"]')->length);
        $this->assertSame('', $this->root($html)->getAttribute('youtube-poster'));

        // The page's own picture, and the picture of the video when asked for.
        $own = $this->dom($this->render('<x-ispa::embed src="https://youtu.be/dQw4w9WgXcQ" poster="/film.jpg" :youtube-poster="false" />'));
        $this->assertSame('/film.jpg', $own->query('//*[@data-part="poster"]')->item(0)->getAttribute('src'));
        $this->assertStringContainsString('i.ytimg.com', $this->render('<x-ispa::embed src="https://youtu.be/dQw4w9WgXcQ" youtube-poster />'));
    }
}
