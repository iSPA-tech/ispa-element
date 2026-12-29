<?php

namespace IspaTech\Element\Blade\Tests;

use Illuminate\Support\Facades\Blade;
use PHPUnit\Framework\Attributes\DataProvider;

/**
 * What a site that changes nothing gets, and what a site that asks for privacy gets.
 *
 * `fixtures/embed-default.json` holds the exact bytes the embed view rendered on `v2` before the site setting was added
 * (commit fa93175d), one entry per case below. Every case whose tag has no `youtube-poster` is also byte for byte what
 * release 2026.12.19 renders. Change an entry only for an intended change of the default output.
 */
class EmbedCompatibilityTest extends TestCase
{
    private const WATCH = 'src="https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s"';

    private const SHORT = 'src="https://youtu.be/dQw4w9WgXcQ"';

    private const VIMEO = 'src="https://vimeo.com/76979871"';

    private const MAP = 'src="https://www.google.com/maps/embed/v1/place?key=K&q=Hue+Citadel"';

    private const MAP_PLAIN = 'src="https://www.google.com/maps/embed?pb=1"';

    private const OTHER = 'src="https://embed.example.test/calendar"';

    /** @return array<string, array{string, string}> case name => the attributes of the tag, and the locale */
    public static function defaultCases(): array
    {
        $cases = [];
        foreach (['youtube watch' => self::WATCH, 'youtube short' => self::SHORT, 'vimeo' => self::VIMEO, 'map with q' => self::MAP, 'map without q' => self::MAP_PLAIN, 'other page' => self::OTHER] as $provider => $src) {
            foreach ([
                'alone' => '',
                'title' => 'title="Welcome film"',
                'ratio 16/9' => 'title="T" ratio="16/9"',
                'ratio 4/3' => 'title="T" ratio="4/3"',
                'ratio 1/1' => 'title="T" ratio="1/1"',
                'ratio auto and height' => 'title="T" ratio="auto" :height="420"',
                'facade on' => 'title="T" :facade="true"',
                'facade off' => 'title="T" :facade="false"',
                'own poster' => 'title="T" poster="/film.jpg"',
                'youtube poster bare' => 'title="T" youtube-poster',
                'youtube poster true' => 'title="T" :youtube-poster="true"',
                'youtube poster false' => 'title="T" :youtube-poster="false"',
                'youtube poster false text' => 'title="T" youtube-poster="false"',
                'youtube poster null' => 'title="T" :youtube-poster="null"',
                'extra attributes' => 'title="T" class="mt-4" id="film" data-track="hero"',
            ] as $option => $attributes) {
                $cases["{$provider}, {$option}"] = [trim("{$src} {$attributes}"), 'en'];
            }
            $cases["{$provider}, Vietnamese"] = [$src, 'vi'];
        }
        $cases['refused address'] = ['src="http://example.com/a" title="x"', 'en'];
        $cases['no address'] = ['title="x"', 'en'];
        $cases['docs example, another page'] = ['src="https://embed.example.test/calendar" title="Course calendar" ratio="4/3" :facade="true"', 'en'];
        $cases['docs example, map'] = ['src="https://www.google.com/maps/embed/v1/place?key=demo&q=Hue+Citadel" title="Our campus" ratio="auto" :height="260"', 'en'];
        $cases['docs example, video'] = ['src="https://youtu.be/dQw4w9WgXcQ?si=abc" title="Welcome film" poster="data:image/svg+xml;base64,PHN2Zy8+"', 'en'];

        return $cases;
    }

    #[DataProvider('defaultCases')]
    public function test_without_the_site_setting_the_output_is_byte_for_byte_the_one_of_v2(string $attributes, string $locale): void
    {
        $expected = json_decode((string) file_get_contents(__DIR__.'/fixtures/embed-default.json'), true, flags: JSON_THROW_ON_ERROR);
        $this->app->setLocale($locale);

        $this->assertSame($expected[$this->dataName()], Blade::render("<x-ispa::embed {$attributes} />"));
    }

    public function test_the_fixture_has_no_case_that_is_no_longer_rendered(): void
    {
        $expected = json_decode((string) file_get_contents(__DIR__.'/fixtures/embed-default.json'), true, flags: JSON_THROW_ON_ERROR);

        $this->assertSame(array_keys(self::defaultCases()), array_keys($expected));
    }

    /** @return array<string, array{string, string, string}> attributes, accessible name, the address the link opens */
    public static function facades(): array
    {
        return [
            'youtube watch' => [self::WATCH.' title="Film"', 'Play video: Film', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s'],
            'youtube short' => [self::SHORT.' title="Film"', 'Play video: Film', 'https://youtu.be/dQw4w9WgXcQ'],
            'vimeo' => [self::VIMEO.' title="Film"', 'Play video: Film', 'https://vimeo.com/76979871'],
            'map' => [self::MAP.' title="Film"', 'Show map: Film', 'https://www.google.com/maps/search/?api=1&query=Hue%20Citadel'],
            'other page behind a facade' => [self::OTHER.' title="Film" :facade="true"', 'Show content: Film', 'https://embed.example.test/calendar'],
        ];
    }

    #[DataProvider('facades')]
    public function test_opted_in_on_the_tag_nothing_of_a_third_party_is_loaded_before_the_press(string $attributes, string $name, string $original): void
    {
        $this->assertPrivateFacade($this->render("<x-ispa::embed {$attributes} :youtube-poster=\"false\" />"), $name, $original);
    }

    #[DataProvider('facades')]
    public function test_opted_in_for_the_site_nothing_of_a_third_party_is_loaded_before_the_press(string $attributes, string $name, string $original): void
    {
        config(['ispa-element.embed.youtube_poster' => false]);

        $this->assertPrivateFacade($this->render("<x-ispa::embed {$attributes} />"), $name, $original);
    }

    public function test_the_site_setting_keeps_the_picture_unless_a_site_changes_it(): void
    {
        $this->assertTrue(config('ispa-element.embed.youtube_poster'));
        $shipped = require __DIR__.'/../config/ispa-element.php';
        $this->assertTrue($shipped['embed']['youtube_poster']);
    }

    public function test_the_tag_wins_over_the_site_setting(): void
    {
        $picture = 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg';
        config(['ispa-element.embed.youtube_poster' => false]);
        foreach (['youtube-poster', ':youtube-poster="true"'] as $switch) {
            $this->assertStringContainsString($picture, $this->render('<x-ispa::embed '.self::SHORT." {$switch} />"), $switch);
        }

        config(['ispa-element.embed.youtube_poster' => true]);
        $this->assertStringNotContainsString('ytimg.com', $this->render('<x-ispa::embed '.self::SHORT.' :youtube-poster="false" />'));
    }

    /** A value read from the environment arrives as text. */
    public function test_the_site_setting_reads_the_text_false_as_off(): void
    {
        foreach (['false', '0', '', 0] as $off) {
            config(['ispa-element.embed.youtube_poster' => $off]);
            $this->assertStringNotContainsString('ytimg.com', $this->render('<x-ispa::embed '.self::SHORT.' />'), var_export($off, true));
        }
    }

    /** @return array<string, array{string}> */
    public static function optIns(): array
    {
        return ['on the tag' => ['tag'], 'for the site' => ['site']];
    }

    #[DataProvider('optIns')]
    public function test_every_earlier_attribute_still_works_with_the_opt_in(string $where): void
    {
        $switch = $where === 'tag' ? ':youtube-poster="false"' : '';
        config(['ispa-element.embed.youtube_poster' => $where === 'tag']);
        $embed = fn (string $src, string $attributes) => $this->render("<x-ispa::embed {$src} {$attributes} {$switch} />");
        $part = fn (string $html, string $name) => $this->dom($html)->query("//*[@data-part=\"{$name}\"]")->item(0);

        // Root attributes, and the data the script reads to build the frame.
        $html = $embed(self::SHORT, 'title="Welcome film" class="mt-4" id="film" data-track="hero"');
        $root = $this->root($html);
        $this->assertSame('i-embed mt-4', $root->getAttribute('class'));
        $this->assertSame('film', $root->getAttribute('id'));
        $this->assertSame('hero', $root->getAttribute('data-track'));
        $this->assertSame('ispaEmbed()', $root->getAttribute('x-data'));
        $this->assertSame('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1', $root->getAttribute('data-frame-src'));
        $this->assertSame('Welcome film', $root->getAttribute('data-title'));
        $this->assertSame('autoplay; encrypted-media; picture-in-picture; fullscreen', $root->getAttribute('data-allow'));
        $this->assertSame('', $root->getAttribute('youtube-poster'));

        foreach (['16/9' => 'aspect-video', '4/3' => 'aspect-4/3', '1/1' => 'aspect-square'] as $ratio => $class) {
            $this->assertStringContainsString($class, $part($embed(self::SHORT, "ratio=\"{$ratio}\""), 'box')->getAttribute('class'));
        }
        $auto = $part($embed(self::MAP, 'ratio="auto" :height="420"'), 'box');
        $this->assertStringContainsString('h-(--embed-height)', $auto->getAttribute('class'));
        $this->assertSame('--embed-height: 420px', $auto->getAttribute('style'));

        // The page's own picture is shown.
        $this->assertSame('/film.jpg', $part($embed(self::SHORT, 'poster="/film.jpg"'), 'poster')->getAttribute('src'));
        // Without a facade the page asks for the frame at once, and the opt-in does not take that back.
        $this->assertSame('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ', $part($embed(self::SHORT, ':facade="false"'), 'frame')->getAttribute('src'));
        // The link under a map stays.
        $this->assertSame('https://www.google.com/maps/search/?api=1&query=Hue%20Citadel', $part($embed(self::MAP, ''), 'map-link')->getAttribute('href'));

        $this->app->setLocale('vi');
        $this->assertSame('Bản đồ', $part($embed(self::MAP, ':facade="false"'), 'frame')->getAttribute('title'));
    }

    /**
     * No third-party address in anything a browser loads by itself; the control is a named link to the original address,
     * which is what still works without JavaScript.
     */
    private function assertPrivateFacade(string $html, string $name, string $original): void
    {
        $dom = $this->dom($html);
        $this->assertSame(0, $dom->query('//iframe | //img | //script | //link | //source | //video | //object | //embed[@src]')->length);
        $this->assertStringNotContainsString('url(', $html);
        foreach ($dom->query('//body//@*') as $attribute) {
            if (preg_match('#(https?:)?//#', $attribute->value)) {
                // `href` is followed on a press only; `data-frame-src` is read by the script on a press only.
                $this->assertContains($attribute->name, ['href', 'data-frame-src'], "{$attribute->name}={$attribute->value}");
            }
        }

        $facade = $dom->query('//*[@data-part="facade"]')->item(0);
        $this->assertSame('a', $facade->tagName);
        $this->assertSame($original, $facade->getAttribute('href'));
        // The name of the link is its text without the icon, which is hidden from assistive technology.
        $this->assertFalse($facade->hasAttribute('aria-label'));
        $this->assertSame($name, trim($facade->textContent));
        $this->assertSame('true', $dom->query('//*[@data-part="play-icon"]')->item(0)->getAttribute('aria-hidden'));
        $this->assertSame('facade', $dom->query('//*[@data-part="box"]')->item(0)->getAttribute('data-state'));
    }
}
