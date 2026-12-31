<?php

namespace IspaTech\Element\Blade\Tests;

class ContentTest extends TestCase
{
    public function test_text_effect_has_the_whole_text_and_no_bare_hiding_class_for_every_effect(): void
    {
        foreach (['mask', 'words', 'highlight', 'rotate'] as $effect) {
            $html = $this->render('<x-ispa::text-effect :effect="$effect" :text="$text" :words="[\'fast\', \'calm\']" />', ['effect' => $effect, 'text' => $effect === 'rotate' ? 'Build {word} sites' : 'Build sites that feel alive']);
            $plain = trim(preg_replace('/\s+/', ' ', strip_tags($html)));
            $this->assertStringContainsString($effect === 'rotate' ? 'Build fast sites' : 'Build sites that feel alive', $plain, $effect);
            preg_match_all('/class="([^"]*)"/', $html, $matches);
            $bare = array_intersect(explode(' ', implode(' ', $matches[1])), ['opacity-0', 'invisible', 'hidden', 'translate-y-full', 'scale-x-0']);
            $this->assertSame([], array_values($bare), $effect);
            $this->assertSame('', $this->root($html)->getAttribute('x-cloak'));
            $this->assertTrue($this->root($html)->hasAttribute('x-ispa-reveal'), $effect.': reveal directive');
        }
    }

    public function test_text_effect_annotate_keeps_the_text_and_adds_a_decorative_mark(): void
    {
        $html = $this->render('<x-ispa::text-effect effect="annotate" text="Read this" />');
        $dom = $this->dom($html);
        $span = $dom->query('//*[@data-mark]')->item(0);
        $this->assertSame('underline', $span->getAttribute('data-mark'));
        $this->assertSame('Read this', $span->firstChild->textContent);
        $this->assertSame('Read this', trim(strip_tags($html)));
        $svg = $dom->query('//svg')->item(0);
        $this->assertSame('true', $svg->getAttribute('aria-hidden'));
        $this->assertSame('none', $svg->getAttribute('preserveaspectratio'));
        $this->assertStringContainsString('text-primary', $svg->getAttribute('class'));
        $path = $dom->query('//path')->item(0);
        $this->assertSame('non-scaling-stroke', $path->getAttribute('vector-effect'));
        $this->assertStringContainsString('expressive:group-data-[reveal=pending]:[clip-path:inset(-1em_100%_-1em_-1em)]', $svg->getAttribute('class'));
        $this->assertStringNotContainsString('stroke-dash', $html);
    }

    public function test_text_effect_circle_has_the_text_once_in_sr_only_and_a_hidden_ring(): void
    {
        $html = $this->render('<x-ispa::text-effect effect="circle" text="New" :size="160" />');
        $dom = $this->dom($html);
        $this->assertSame('New', trim($dom->query('//span[@data-part="text"]')->item(0)->textContent));
        $this->assertStringContainsString('sr-only', $dom->query('//span[@data-part="text"]')->item(0)->getAttribute('class'));
        $svg = $dom->query('//svg[@data-part="ring"]')->item(0);
        $this->assertSame('true', $svg->getAttribute('aria-hidden'));
        $this->assertStringContainsString('width: 160px', $svg->getAttribute('style'));
        $this->assertStringContainsString('max-w-full', $svg->getAttribute('class'));
        $id = $dom->query('//path[@id]')->item(0)->getAttribute('id');
        $textPath = $dom->query('//textPath')->item(0) ?? $dom->query('//*[local-name()="textPath" or local-name()="textpath"]')->item(0);
        $this->assertSame('#'.$id, $textPath->getAttribute('href'));
        $this->assertSame('238.76', $textPath->getAttribute('textLength') ?: $textPath->getAttribute('textlength'));
        // The twin of core `circleLayout`: five copies of a short text at the largest size.
        $this->assertSame('New • New • New • New • New • ', $textPath->textContent);
        $this->assertSame('11', $dom->query('//text')->item(0)->getAttribute('font-size'));
        // A long text is written once, smaller.
        $long = $this->dom($this->render('<x-ispa::text-effect effect="circle" text="Free delivery on every order placed this week" />'));
        $this->assertSame('7.1', $long->query('//text')->item(0)->getAttribute('font-size'));
        $this->assertSame('Free delivery on every order placed this week • ', $long->query('//*[local-name()="textPath" or local-name()="textpath"]')->item(0)->textContent);
    }

    public function test_text_effect_circle_turns_only_through_expressive_utilities(): void
    {
        $class = fn (string $attributes) => $this->dom($this->render('<x-ispa::text-effect effect="circle" text="Hi" '.$attributes.' />'))->query('//svg/g')->item(0)->getAttribute('class');
        $this->assertStringContainsString('origin-[50px_50px]', $class(''));
        $this->assertStringNotContainsString('animate', $this->dom($this->render('<x-ispa::text-effect effect="circle" text="Hi" />'))->query('//svg')->item(0)->getAttribute('class'), 'the svg box itself never turns');
        $this->assertStringContainsString('expressive:animate-spin-slow', $class(''));
        $this->assertStringContainsString('expressive:[animation-duration:2s]', $class('speed="normal"'));
        $this->assertStringNotContainsString('animate', $class('speed="none"'));
        $this->assertStringContainsString('expressive:animate-spin-slow', $class('speed="bogus"'));
        foreach (explode(' ', $class('')) as $name) {
            $this->assertFalse(str_contains($name, 'animate') && ! str_starts_with($name, 'expressive:'), $name);
        }
        // Empty text: no ring, escaped text, and two rings do not share a path id.
        $this->assertSame(0, $this->dom($this->render('<x-ispa::text-effect effect="circle" text="  " />'))->query('//svg')->length);
        $this->assertStringNotContainsString('<b>', $this->render('<x-ispa::text-effect effect="circle" :text="$t" />', ['t' => '<b>x</b>']));
        $two = $this->dom($this->render('<x-ispa::text-effect effect="circle" text="One" /><x-ispa::text-effect effect="circle" text="Two" />'));
        $ids = array_map(fn (\DOMElement $p) => $p->getAttribute('id'), iterator_to_array($two->query('//path[@id]')));
        $this->assertCount(2, $ids);
        $this->assertNotSame($ids[0], $ids[1]);
    }

    public function test_text_effect_annotate_marks_colours_and_unknown_values(): void
    {
        $paths = [];
        foreach (['underline', 'circle', 'box', 'highlight'] as $mark) {
            $dom = $this->dom($this->render('<x-ispa::text-effect effect="annotate" text="Hi" mark="'.$mark.'" />'));
            $paths[] = $dom->query('//path')->item(0)->getAttribute('d');
            $this->assertSame($mark, $dom->query('//*[@data-mark]')->item(0)->getAttribute('data-mark'));
        }
        $this->assertCount(4, array_unique($paths));
        $band = $this->dom($this->render('<x-ispa::text-effect effect="annotate" text="Hi" mark="highlight" color="warning" />'));
        $this->assertStringContainsString('-z-10', $band->query('//svg')->item(0)->getAttribute('class'));
        $this->assertStringContainsString('text-warning', $band->query('//svg')->item(0)->getAttribute('class'));
        $this->assertStringContainsString('fill-warning-soft', $band->query('//path')->item(0)->getAttribute('class'));
        $odd = $this->dom($this->render('<x-ispa::text-effect effect="annotate" text="Hi" mark="nope" color="nope" />'));
        $this->assertSame('underline', $odd->query('//*[@data-mark]')->item(0)->getAttribute('data-mark'));
        $this->assertStringContainsString('text-primary', $odd->query('//svg')->item(0)->getAttribute('class'));
    }

    public function test_text_effect_words_wrap_each_word_and_cap_the_stagger(): void
    {
        $dom = $this->dom($this->render('<x-ispa::text-effect text="Build sites that feel alive" />'));
        $this->assertSame(['Build', 'sites', 'that', 'feel', 'alive'], array_map(fn ($n) => $n->textContent, iterator_to_array($dom->query('//*[@data-part="word"]'))));
        $this->assertSame('Build sites that feel alive', trim($dom->query('//body/*')->item(0)->textContent));
        $this->assertStringContainsString('--d: 120ms', $dom->query('//*[@data-part="word"]')->item(2)->getAttribute('style'));

        $long = $this->dom($this->render('<x-ispa::text-effect :text="$t" />', ['t' => implode(' ', array_map(fn ($i) => "w{$i}", range(0, 19)))]));
        $this->assertStringContainsString('--d: 660ms', $long->query('//*[@data-part="word"]')->item(19)->getAttribute('style'));
    }

    public function test_text_effect_mask_highlight_and_tag(): void
    {
        $mask = $this->dom($this->render('<x-ispa::text-effect effect="mask" :text="$t" />', ['t' => "First line\nSecond line"]));
        $this->assertSame(['First line', 'Second line'], array_map(fn ($n) => trim($n->textContent), iterator_to_array($mask->query('//*[@data-part="line"]'))));

        $this->assertSame('Build sites', trim($this->dom($this->render('<x-ispa::text-effect effect="highlight" text="Build sites" />'))->query('//mark')->item(0)->textContent));
        $this->assertSame('h1', $this->root($this->render('<x-ispa::text-effect as="h1" text="Hi" />'))->tagName);
        $this->assertSame('span', $this->root($this->render('<x-ispa::text-effect text="Hi" />'))->tagName);
        $this->assertSame('span', $this->root($this->render('<x-ispa::text-effect as="script><img" text="Hi" />'))->tagName, 'an unsafe tag name falls back to span');
    }

    public function test_text_effect_escapes_text_and_handles_empty(): void
    {
        $dom = $this->dom($this->render('<x-ispa::text-effect :text="$t" />', ['t' => '<b>x</b> & y']));
        $this->assertSame(0, $dom->query('//b')->length);
        $this->assertSame('<b>x</b> & y', trim($dom->query('//body/*')->item(0)->textContent));
        $this->assertSame('', trim($this->root($this->render('<x-ispa::text-effect text="" />'))->textContent));
    }

    public function test_text_effect_rotate(): void
    {
        $still = $this->dom($this->render('<x-ispa::text-effect effect="rotate" text="Sites that feel {word}" :words="[\'alive\', \'calm\']" />'));
        $this->assertSame('alive', trim($still->query('//*[@data-part="rotating-word"]')->item(0)->textContent));
        $this->assertSame(0, $still->query('//button | //*[@data-part="list"]')->length);
        $this->assertFalse($still->query('//*[@data-part="rotating-word"]')->item(0)->hasAttribute('aria-hidden'));
        $this->assertSame('Sites that feel alive', trim($still->query('//body/*')->item(0)->textContent));

        $auto = $this->dom($this->render('<x-ispa::text-effect effect="rotate" autoplay :interval="1000" text="Sites that feel {word}" :words="[\'alive\', \'calm\', \'fast\']" />'));
        $root = $auto->query('//body/*')->item(0);
        $this->assertSame('ispaTextEffect({ interval: 1000 })', $root->getAttribute('x-data'));
        $this->assertSame('["alive","calm","fast"]', $root->getAttribute('data-words'));
        $this->assertSame('alive, calm, fast', trim($auto->query('//*[@data-part="list"]')->item(0)->textContent));
        $this->assertSame('true', $auto->query('//*[@data-part="rotating-word"]')->item(0)->getAttribute('aria-hidden'));
        $button = $auto->query('//button')->item(0);
        $this->assertSame('false', $button->getAttribute('aria-pressed'));
        $this->assertSame('Pause the rotating word', $button->getAttribute('aria-label'));
        $this->assertTrue($button->hasAttribute('hidden'), 'the button waits for Alpine to show it');

        $noToken = $this->dom($this->render('<x-ispa::text-effect effect="rotate" text="We build" :words="[\'fast\']" />'));
        $this->assertSame('We build fast', trim($noToken->query('//body/*')->item(0)->textContent));
    }

    public function test_copy_button_renders_the_idle_state_and_its_script_config(): void
    {
        $html = $this->render('<x-ispa::copy-button value="sk_live_123" :timeout="1500" />');
        $dom = $this->dom($html);
        $root = $dom->query('//body/*')->item(0);

        $this->assertSame('idle', $root->getAttribute('data-state'));
        $this->assertStringContainsString('ispaCopyButton(', $root->getAttribute('x-data'));
        $this->assertStringContainsString('1500', $root->getAttribute('x-data'));
        $this->assertSame(['idle' => 'Copy', 'copied' => 'Copied', 'failed' => 'Copy failed, select the text'], json_decode($root->getAttribute('data-labels'), true));
        $this->assertSame('Copy', trim($dom->query('//button//*[@data-part="label"]')->item(0)->textContent));
        $this->assertSame('button', $dom->query('//button')->item(0)->getAttribute('type'));
        $live = $dom->query('//*[@data-part="live-region"]')->item(0);
        $this->assertSame('polite', $live->getAttribute('aria-live'));
        $this->assertStringContainsString('sr-only', $live->getAttribute('class'));
    }

    public function test_copy_button_labels_follow_the_page_language_and_props(): void
    {
        $this->app->setLocale('vi');
        $labels = json_decode($this->root($this->render('<x-ispa::copy-button value="x" />'))->getAttribute('data-labels'), true);
        $this->assertSame('Đã sao chép', $labels['copied']);

        $custom = $this->root($this->render('<x-ispa::copy-button value="x" label="Copy key" copied-label="Done" failed-label="Nope" />'));
        $this->assertSame(['idle' => 'Copy key', 'copied' => 'Done', 'failed' => 'Nope'], json_decode($custom->getAttribute('data-labels'), true));
    }

    public function test_copy_button_slot_replaces_the_label_and_label_names_the_button(): void
    {
        $dom = $this->dom($this->render('<x-ispa::copy-button value="x" label="Copy API key"><span class="sr-only">icon only</span></x-ispa::copy-button>'));
        $this->assertSame('Copy API key', $dom->query('//button')->item(0)->getAttribute('aria-label'));
        $this->assertSame(0, $dom->query('//*[@data-part="label"]')->length);
    }

    public function test_copy_button_passes_target_variant_size_and_disabled(): void
    {
        $dom = $this->dom($this->render('<x-ispa::copy-button target="#cmd" variant="primary" size="md" disabled />'));
        $this->assertStringContainsString('#cmd', $dom->query('//body/*')->item(0)->getAttribute('x-data'));
        $button = $dom->query('//button')->item(0);
        $this->assertStringContainsString('bg-primary', $button->getAttribute('class'));
        $this->assertTrue($button->hasAttribute('disabled'));
    }

    public function test_logo_marquee_is_a_static_grid_by_default(): void
    {
        $html = $this->render('<x-ispa::logo-marquee><img src="/a.svg" alt="Acme" /></x-ispa::logo-marquee>');
        $dom = $this->dom($html);
        $this->assertSame(1, $dom->query('//*[@data-part="track"]')->length);
        $this->assertSame(0, $dom->query('//button')->length);
        $this->assertStringNotContainsString('animate-marquee', $html);
        $this->assertSame(1, $dom->query('//img')->length);
    }

    public function test_logo_marquee_autoplay_writes_a_hidden_inert_second_copy_and_a_pause_button(): void
    {
        $html = $this->render('<x-ispa::logo-marquee autoplay :duration="25" direction="right" label="Our customers"><img src="/a.svg" alt="Acme" /></x-ispa::logo-marquee>');
        $dom = $this->dom($html);
        $copies = $dom->query('//*[@data-part="copy"]');
        $this->assertSame(2, $copies->length);
        $this->assertSame('', $copies->item(0)->getAttribute('aria-hidden'));
        $this->assertSame('true', $copies->item(1)->getAttribute('aria-hidden'));
        $this->assertTrue($copies->item(1)->hasAttribute('inert'));
        $track = $dom->query('//*[@data-part="track"]')->item(0);
        $this->assertStringContainsString('motion-safe:animate-marquee', $track->getAttribute('class'));
        $this->assertStringContainsString('[animation-direction:reverse]', $track->getAttribute('class'));
        $this->assertStringContainsString('--marquee-duration: 25s', $track->getAttribute('style'));
        $button = $dom->query('//button')->item(0);
        $this->assertSame('Pause', $button->getAttribute('aria-label'));
        $this->assertFalse($button->hasAttribute('aria-pressed'));
        $root = $this->root($html);
        $this->assertSame('region', $root->getAttribute('role'));
        $this->assertSame('Our customers', $root->getAttribute('aria-label'));
        $this->assertSame('false', $root->getAttribute('data-paused'));
        $this->assertSame('Play', $root->getAttribute('data-play'));
        $this->assertStringContainsString('ispaMarquee', $root->getAttribute('x-data'));
    }

    public function test_logo_marquee_reads_the_text_false_as_false(): void
    {
        $this->assertStringNotContainsString('animate-marquee', $this->render('<x-ispa::logo-marquee autoplay="false">x</x-ispa::logo-marquee>'));
        $this->assertStringNotContainsString('hover:[animation-play-state:paused]', $this->render('<x-ispa::logo-marquee autoplay pause-on-hover="false">x</x-ispa::logo-marquee>'));
    }

    public function test_logo_marquee_hover_pause_can_be_turned_off(): void
    {
        $on = $this->render('<x-ispa::logo-marquee autoplay>x</x-ispa::logo-marquee>');
        $off = $this->render('<x-ispa::logo-marquee autoplay :pause-on-hover="false">x</x-ispa::logo-marquee>');
        $this->assertStringContainsString('hover:[animation-play-state:paused]', $on);
        $this->assertStringNotContainsString('hover:[animation-play-state:paused]', $off);
    }

    public function test_carousel_is_a_region_with_a_focusable_snap_strip_and_hidden_controls_until_the_script_runs(): void
    {
        $html = $this->render('<x-ispa::carousel label="Gallery" per-view="3" aspect="16/9"><x-ispa::carousel-item>One</x-ispa::carousel-item><x-ispa::carousel-item>Two</x-ispa::carousel-item></x-ispa::carousel>');
        $dom = $this->dom($html);
        $root = $this->root($html);
        $this->assertSame('region', $root->getAttribute('role'));
        $this->assertSame('carousel', $root->getAttribute('aria-roledescription'));
        $this->assertSame('Gallery', $root->getAttribute('aria-label'));
        $viewport = $dom->query('//*[@data-part="viewport"]')->item(0);
        $this->assertSame('0', $viewport->getAttribute('tabindex'));
        $this->assertStringContainsString('lg:[&>*]:basis-1/3', $viewport->getAttribute('class'));
        $this->assertStringContainsString('--carousel-aspect: 16/9', $viewport->getAttribute('style'));
        $this->assertSame(2, $dom->query('//*[@aria-roledescription="slide"]')->length);
        $this->assertSame('group', $dom->query('//*[@aria-roledescription="slide"]')->item(0)->getAttribute('role'));
        foreach (['previous', 'next'] as $part) {
            $this->assertTrue($dom->query('//*[@data-part="'.$part.'"]')->item(0)->hasAttribute('hidden'), $part.' starts hidden');
        }
        $this->assertSame(0, $dom->query('//*[@data-part="pause"]')->length, 'no pause button without autoplay');
        $this->assertSame('Slide {n} of {total}', $root->getAttribute('data-slide-label'));
    }

    public function test_carousel_autoplay_adds_a_pause_button_and_silences_the_strip(): void
    {
        $html = $this->render('<x-ispa::carousel autoplay :interval="3000" loop><x-ispa::carousel-item>One</x-ispa::carousel-item></x-ispa::carousel>');
        $dom = $this->dom($html);
        $this->assertSame(1, $dom->query('//*[@data-part="pause"]')->length);
        $this->assertSame('Pause autoplay', $dom->query('//*[@data-part="pause"]')->item(0)->getAttribute('aria-label'));
        $this->assertSame('off', $dom->query('//*[@data-part="status"]')->item(0)->getAttribute('aria-live'));
        $config = $this->root($html)->getAttribute('x-data');
        $this->assertStringContainsString('\\u0022autoplay\\u0022:true', $config);
        $this->assertStringContainsString('\\u0022interval\\u0022:3000', $config);
    }

    public function test_carousel_arrows_and_dots_can_be_switched_off_and_a_bad_aspect_is_dropped(): void
    {
        $html = $this->render('<x-ispa::carousel :arrows="false" :dots="false" aspect="x;y"><x-ispa::carousel-item>One</x-ispa::carousel-item></x-ispa::carousel>');
        $dom = $this->dom($html);
        $this->assertSame(0, $dom->query('//button | //template')->length);
        $this->assertFalse($dom->query('//*[@data-part="viewport"]')->item(0)->hasAttribute('style'));
    }

    public function test_testimonial_is_a_figure_with_real_text_a_decorative_avatar_and_read_only_stars(): void
    {
        $html = $this->render('<x-ispa::testimonial quote="It cut our reporting time in half." author="Linh Trần" role="Head of operations, Acme" avatar="/linh.jpg" :rating="4.5" />');
        $dom = $this->dom($html);
        $this->assertSame('figure', $this->root($html)->tagName);
        $this->assertSame('It cut our reporting time in half.', trim($dom->query('//blockquote/p')->item(0)->textContent));
        $this->assertStringContainsString('Linh Trần', $dom->query('//figcaption')->item(0)->textContent);
        $this->assertStringContainsString('Head of operations, Acme', $dom->query('//figcaption')->item(0)->textContent);
        $this->assertSame('', $dom->query('//figcaption//img')->item(0)->getAttribute('alt'));
        $this->assertSame(1, $dom->query('//*[@data-part="rating"]')->length);
        $this->assertStringContainsString('4.5', $dom->query('//*[@data-part="rating"]//*[@role="img"]')->item(0)->getAttribute('aria-label'));
        $bare = $this->dom($this->render('<x-ispa::testimonial quote="Q" author="A" />'));
        $this->assertSame(0, $bare->query('//img')->length);
        $this->assertSame(0, $bare->query('//*[@data-part="rating"]')->length);
    }

    public function test_testimonial_writes_review_json_ld_only_with_all_three_conditions(): void
    {
        $item = ['name' => 'Acme Cloud', 'type' => 'SoftwareApplication'];
        $count = fn (string $html) => $this->dom($html)->query('//script[@type="application/ld+json"]')->length;
        $this->assertSame(0, $count($this->render('<x-ispa::testimonial quote="Q" author="A" json-ld :rating="5" />')), 'no itemReviewed');
        $this->assertSame(0, $count($this->render('<x-ispa::testimonial quote="Q" author="A" json-ld :item-reviewed="$i" />', ['i' => $item])), 'no rating');
        $this->assertSame(0, $count($this->render('<x-ispa::testimonial quote="Q" author="A" :item-reviewed="$i" :rating="5" />', ['i' => $item])), 'jsonLd off');
        $html = $this->render('<x-ispa::testimonial quote="</script><b>x" author="A" json-ld :rating="4" :item-reviewed="$i" />', ['i' => $item]);
        $this->assertSame(1, $count($html));
        $this->assertStringNotContainsString('</script><b>', $html);
        $script = $this->dom($html)->query('//script[@type="application/ld+json"]')->item(0)->textContent;
        $data = json_decode($script, true);
        $this->assertSame('Review', $data['@type']);
        $this->assertSame('</script><b>x', $data['reviewBody']);
        $this->assertSame(['@type' => 'Rating', 'ratingValue' => 4, 'bestRating' => 5], $data['reviewRating']);
        $this->assertSame(['@type' => 'SoftwareApplication', 'name' => 'Acme Cloud'], $data['itemReviewed']);
    }

    public function test_lightbox_thumbnails_are_links_to_the_full_file_and_the_dialog_has_no_image_src(): void
    {
        $items = [['src' => '/a-full.jpg', 'thumb' => '/a.jpg', 'alt' => 'Sunrise over the bay', 'caption' => 'Sunrise', 'width' => 400, 'height' => 300], ['src' => '/b-full.jpg', 'alt' => 'A quiet street']];
        $html = $this->render('<x-ispa::lightbox :items="$items" :columns="4" ratio="16/9" />', ['items' => $items]);
        $dom = $this->dom($html);
        $links = $dom->query('//a[@data-part="thumbnail"]');
        $this->assertSame(2, $links->length);
        $this->assertSame('/a-full.jpg', $links->item(0)->getAttribute('href'));
        $this->assertSame('Sunrise', $links->item(0)->getAttribute('data-caption'));
        $this->assertStringContainsString('aspect-ratio: 16/9', $links->item(0)->getAttribute('style'));
        $first = $dom->query('//a[@data-part="thumbnail"]//img')->item(0);
        $this->assertSame('/a.jpg', $first->getAttribute('src'));
        $this->assertSame('Sunrise over the bay', $first->getAttribute('alt'));
        $this->assertSame('lazy', $first->getAttribute('loading'));
        $this->assertSame('/b-full.jpg', $dom->query('//a[@data-part="thumbnail"]//img')->item(1)->getAttribute('src'));
        $this->assertStringContainsString('lg:grid-cols-4', $dom->query('//*[@data-part="grid"]')->item(0)->getAttribute('class'));
        $this->assertSame(1, $dom->query('//dialog')->length);
        $this->assertFalse($dom->query('//dialog//img')->item(0)->hasAttribute('src'), 'the full file is requested only after opening');
        $this->assertFalse($dom->query('//dialog')->item(0)->hasAttribute('open'));
        foreach (['close', 'zoom', 'previous', 'next', 'counter'] as $part) {
            $this->assertSame(1, $dom->query('//dialog//*[@data-part="'.$part.'"]')->length, $part);
        }
        $this->assertSame('{n} of {total}', $this->root($html)->getAttribute('data-counter-label'));
    }

    public function test_lightbox_with_no_items_has_no_dialog_and_one_item_has_no_arrows(): void
    {
        $empty = $this->dom($this->render('<x-ispa::lightbox :items="[]" />'));
        $this->assertSame(0, $empty->query('//dialog')->length);
        $this->assertSame(0, $empty->query('//a')->length);
        $one = $this->dom($this->render('<x-ispa::lightbox :items="$i" />', ['i' => [['src' => '/a.jpg', 'alt' => 'A']]]));
        $this->assertSame(0, $one->query('//*[@data-part="previous"] | //*[@data-part="next"]')->length);
        $junk = $this->dom($this->render('<x-ispa::lightbox :items="[1, 2, 3, [\'alt\' => \'no src\']]" />'));
        $this->assertSame(0, $junk->query('//a')->length);
    }

    public function test_toc_is_a_navigation_of_real_anchors_with_a_toggle_that_the_script_reveals(): void
    {
        $items = [['id' => 'intro', 'label' => 'Intro'], ['id' => 'setup', 'label' => 'Setup', 'level' => 2], ['id' => 'keys', 'label' => 'Keys', 'level' => 3]];
        $html = $this->render('<x-ispa::toc :items="$items" />', ['items' => $items]);
        $dom = $this->dom($html);
        $this->assertSame('nav', $this->root($html)->tagName);
        $this->assertSame('On this page', $this->root($html)->getAttribute('aria-label'));
        $links = $dom->query('//a[@data-part="link"]');
        $this->assertSame(['#intro', '#setup', '#keys'], array_map(fn ($a) => $a->getAttribute('href'), iterator_to_array($links)));
        $this->assertStringContainsString('pl-6', $links->item(2)->getAttribute('class'));
        $this->assertStringNotContainsString('pl-6', $links->item(0)->getAttribute('class'));
        $list = $dom->query('//*[@data-part="list"]')->item(0);
        $button = $dom->query('//button')->item(0);
        $this->assertSame($list->getAttribute('id'), $button->getAttribute('aria-controls'));
        $this->assertTrue($button->hasAttribute('hidden'), 'the toggle is shown by the script, so without it the list stays open');
        $this->assertStringNotContainsString('hidden', $list->getAttribute('class'), 'the list is not hidden in the server markup');
        $this->assertSame('Contents', $this->root($this->render('<x-ispa::toc :items="$items" title="Contents" />', ['items' => $items]))->getAttribute('aria-label'));
    }

    public function test_toc_chips_is_a_scrollable_row_of_links_without_the_narrow_screen_button(): void
    {
        $items = [['id' => 'intro', 'label' => 'Intro'], ['id' => 'setup', 'label' => 'Setup'], ['id' => 'keys', 'label' => 'Keys', 'level' => 3]];
        $html = $this->render('<x-ispa::toc layout="chips" :items="$items" />', ['items' => $items]);
        $dom = $this->dom($html);
        $this->assertSame('chips', $this->root($html)->getAttribute('data-layout'));
        $this->assertSame('ispaToc()', $this->root($html)->getAttribute('x-data'));
        $this->assertSame(0, $dom->query('//button')->length);
        $this->assertSame(0, $dom->query('//*[@data-part="title"]')->length);
        $strip = $dom->query('//*[@data-part="list"]')->item(0);
        $this->assertStringContainsString('overflow-x-auto', $strip->getAttribute('class'));
        $this->assertStringContainsString('[&::-webkit-scrollbar]:hidden', $strip->getAttribute('class'));
        $links = $dom->query('//a[@data-part="link"]');
        $this->assertSame(['#intro', '#setup', '#keys'], array_map(fn ($a) => $a->getAttribute('href'), iterator_to_array($links)));
        $this->assertSame(['intro', 'setup', 'keys'], array_map(fn ($a) => $a->getAttribute('data-id'), iterator_to_array($links)));
        $this->assertStringContainsString('focus-visible:-outline-offset-2', $links->item(0)->getAttribute('class'));
        $this->assertStringContainsString('aria-[current=location]:bg-primary-soft', $links->item(0)->getAttribute('class'));
        $this->assertStringNotContainsString('sticky', $this->root($html)->getAttribute('class'));
    }

    public function test_toc_chips_sticky_and_the_list_layout_stay_apart(): void
    {
        $items = [['id' => 'intro', 'label' => 'Intro']];
        $sticky = $this->root($this->render('<x-ispa::toc layout="chips" sticky :items="$items" />', ['items' => $items]));
        $this->assertStringContainsString('sticky top-0', $sticky->getAttribute('class'));
        $list = $this->root($this->render('<x-ispa::toc sticky :items="$items" />', ['items' => $items]));
        $this->assertStringNotContainsString('sticky top-0', $list->getAttribute('class'));
        $this->assertFalse($list->hasAttribute('data-layout'));
    }

    public function test_toc_with_no_items_renders_nothing_and_skips_bad_entries(): void
    {
        $this->assertSame('', trim($this->render('<x-ispa::toc :items="[]" />')));
        $this->assertSame('', trim($this->render('<x-ispa::toc :items="[1, 2, [\'id\' => \'x\']]" />')));
    }

    public function test_banner_is_written_hidden_and_fixed_with_roles_by_variant(): void
    {
        $announcement = $this->root($this->render('<x-ispa::banner label="News">We launched.</x-ispa::banner>'));
        $this->assertTrue($announcement->hasAttribute('hidden'), 'hidden in the server markup so a cached page stays cacheable');
        $this->assertSame('region', $announcement->getAttribute('role'));
        $this->assertSame('News', $announcement->getAttribute('aria-label'));
        $this->assertStringContainsString('fixed', $announcement->getAttribute('class'));
        $this->assertStringContainsString('top-0', $announcement->getAttribute('class'));

        $consent = $this->root($this->render('<x-ispa::banner variant="consent" storage-key="cookies">Cookies.</x-ispa::banner>'));
        $this->assertSame('dialog', $consent->getAttribute('role'));
        $this->assertSame('false', $consent->getAttribute('aria-modal'));
        $this->assertStringContainsString('bottom-0', $consent->getAttribute('class'));
        $this->assertStringContainsString('\\u0022variant\\u0022:\\u0022consent\\u0022', $consent->getAttribute('x-data'));
        $this->assertStringContainsString('\\u0022key\\u0022:\\u0022cookies\\u0022', $consent->getAttribute('x-data'));

        $popup = $this->root($this->render('<x-ispa::banner variant="popup" placement="bottom-start" :dismiss-for="1">Hi</x-ispa::banner>'));
        $this->assertStringContainsString('left-4', $popup->getAttribute('class'));
        $this->assertStringContainsString('\\u0022days\\u0022:1', $popup->getAttribute('x-data'));
    }

    public function test_banner_rotating_messages_are_all_in_the_markup_with_controls(): void
    {
        $dom = $this->dom($this->render('<x-ispa::banner :messages="[\'Free shipping\', \'New range <b>\', \'Book a visit\']" :interval="2500" />'));
        $items = iterator_to_array($dom->query('//*[@data-part="messages"]/p'));
        $this->assertSame(['Free shipping', 'New range <b>', 'Book a visit'], array_map(fn (\DOMElement $p) => trim($p->textContent), $items));
        $this->assertSame(['true', 'false', 'false'], array_map(fn (\DOMElement $p) => $p->getAttribute('data-current'), $items));
        $this->assertStringContainsString('data-[current=false]:invisible', $items[1]->getAttribute('class'));
        $this->assertSame(0, $dom->query('//*[@data-part="messages"]//b')->length, 'messages are escaped text');
        $this->assertSame('polite', $dom->query('//*[@data-part="live"]')->item(0)->getAttribute('aria-live'));
        $this->assertSame('', trim($dom->query('//*[@data-part="live"]')->item(0)->textContent));
        $this->assertSame('Previous message', $dom->query('//button[@data-part="previous"]')->item(0)->getAttribute('aria-label'));
        $this->assertSame('Next message', $dom->query('//button[@data-part="next"]')->item(0)->getAttribute('aria-label'));
        $this->assertSame('Pause', $dom->query('//button[@data-part="toggle"]')->item(0)->getAttribute('aria-label'));
        $this->assertTrue($dom->query('//button[@data-part="toggle"]')->item(0)->hasAttribute('hidden'), 'the script shows it, never under reduced motion');
        $data = html_entity_decode($dom->query('//body/*')->item(0)->getAttribute('x-data'));
        $this->assertStringContainsString('\u0022interval\u0022:2500', $data);
        $this->assertStringContainsString('\u0022messages\u0022', $data);
    }

    public function test_banner_with_one_message_has_no_controls_and_the_interval_has_a_floor(): void
    {
        $one = $this->dom($this->render('<x-ispa::banner :messages="[\'Only one\']" />'));
        $this->assertSame('Only one', trim($one->query('//*[@data-part="messages"]/p')->item(0)->textContent));
        $this->assertSame(0, $one->query('//*[@data-part="rotate"]')->length);
        $this->assertSame(0, $one->query('//*[@data-part="live"]')->length);

        $fast = $this->dom($this->render('<x-ispa::banner :messages="[\'a\', \'b\']" :interval="10" />'));
        $this->assertStringContainsString('\u0022interval\u0022:1000', html_entity_decode($fast->query('//body/*')->item(0)->getAttribute('x-data')));

        // Messages replace the slot; without them the slot stays.
        $slot = $this->dom($this->render('<x-ispa::banner>Plain text</x-ispa::banner>'));
        $this->assertSame(0, $slot->query('//*[@data-part="messages"]')->length);
        $this->assertStringContainsString('Plain text', $slot->query('//*[@data-part="content"]')->item(0)->textContent);
    }

    public function test_banner_rotation_strings_are_in_vietnamese(): void
    {
        app()->setLocale('vi');
        $dom = $this->dom($this->render('<x-ispa::banner :messages="[\'a\', \'b\']" />'));
        $this->assertSame('Thông báo sau', $dom->query('//button[@data-part="next"]')->item(0)->getAttribute('aria-label'));
        $this->assertSame('Tạm dừng', $dom->query('//button[@data-part="toggle"]')->item(0)->getAttribute('aria-label'));
    }

    public function test_banner_actions_slot_and_close_button(): void
    {
        $html = $this->render('<x-ispa::banner variant="consent">Cookies.<x-slot:actions><button type="button" x-on:click="close()">OK</button></x-slot:actions></x-ispa::banner>');
        $dom = $this->dom($html);
        $this->assertSame('OK', trim($dom->query('//*[@data-part="actions"]/button')->item(0)->textContent));
        $this->assertSame(1, $dom->query('//*[@data-part="close"]')->length);
        $none = $this->dom($this->render('<x-ispa::banner :dismissible="false">Hi</x-ispa::banner>'));
        $this->assertSame(0, $none->query('//*[@data-part="close"]')->length);
        $this->assertSame(0, $none->query('//*[@data-part="actions"]')->length);
    }

    public function test_action_bar_is_hidden_and_inert_until_open(): void
    {
        $closed = $this->root($this->render('<x-ispa::action-bar />'));
        $this->assertTrue($closed->hasAttribute('hidden'));
        $this->assertTrue($closed->hasAttribute('inert'));
        $this->assertStringContainsString('bottom-4', $closed->getAttribute('class'));

        $open = $this->root($this->render('<x-ispa::action-bar :open="true" />'));
        $this->assertFalse($open->hasAttribute('hidden'));
        $this->assertFalse($open->hasAttribute('inert'));
    }

    public function test_action_bar_message_by_variant_with_a_status_role(): void
    {
        $dom = $this->dom($this->render('<x-ispa::action-bar :open="true" />'));
        $this->assertSame('You have unsaved changes', trim($dom->query('//*[@data-part="message"]')->item(0)->textContent));
        $this->assertSame('status', $dom->query('//*[@data-part="message"]')->item(0)->getAttribute('role'));
        $bulk = $this->dom($this->render('<x-ispa::action-bar :open="true" variant="bulk" :count="3" />'));
        $this->assertSame('3 selected', trim($bulk->query('//*[@data-part="message"]')->item(0)->textContent));
        $zero = $this->dom($this->render('<x-ispa::action-bar :open="true" variant="bulk" count="nope" />'));
        $this->assertSame('0 selected', trim($zero->query('//*[@data-part="message"]')->item(0)->textContent));
        $custom = $this->dom($this->render('<x-ispa::action-bar :open="true" message="Draft not saved" />'));
        $this->assertSame('Draft not saved', trim($custom->query('//*[@data-part="message"]')->item(0)->textContent));
    }

    public function test_action_bar_actions_slot_and_event_wiring(): void
    {
        $html = $this->render('<x-ispa::action-bar :open="true">Body<x-slot:actions><button type="button">Save</button></x-slot:actions></x-ispa::action-bar>');
        $dom = $this->dom($html);
        $this->assertSame('Save', trim($dom->query('//*[@data-part="actions"]/button')->item(0)->textContent));
        $root = $this->root($html);
        $this->assertStringContainsString('ispaActionBar', $root->getAttribute('x-data'));
        $this->assertSame('update($event.detail)', $root->getAttribute('x-on:ispa-action-bar.window'));
    }

    public function test_rating_summary_numbers_rows_and_pct(): void
    {
        $dom = $this->dom($this->render('<x-ispa::rating-summary :average="4.6" :count="1234" :distribution="[5 => 617, 4 => 0]" />'));
        $this->assertSame('4.6', trim($dom->query('//*[@data-part="average"]')->item(0)->textContent));
        $this->assertSame('1,234 reviews', trim($dom->query('//*[@data-part="count"]')->item(0)->textContent));
        $this->assertSame(5, $dom->query('//*[@data-part="row"]')->length);
        $this->assertSame('5 stars', trim($dom->query('//*[@data-part="label"]')->item(0)->textContent));
        $this->assertStringContainsString('--pct: 0.5', $dom->query('//*[@data-part="fill"]')->item(0)->getAttribute('style'));
        $this->assertSame(0, $dom->query('//button')->length);
    }

    public function test_rating_summary_writes_one_star_and_one_review_in_the_singular(): void
    {
        $dom = $this->dom($this->render('<x-ispa::rating-summary :average="1" :count="1" :distribution="[1 => 1]" />'));
        $this->assertSame('1 review', trim($dom->query('//*[@data-part="count"]')->item(0)->textContent));
        $this->assertSame('2 stars', trim($dom->query('//*[@data-part="label"]')->item(3)->textContent));
        $this->assertSame('1 star', trim($dom->query('//*[@data-part="label"]')->item(4)->textContent));
    }

    public function test_rating_summary_zero_reviews_and_over_count_never_break(): void
    {
        $zero = $this->render('<x-ispa::rating-summary :average="0" :count="0" />');
        $this->assertStringNotContainsString('NaN', $zero);
        $this->assertStringContainsString('--pct: 0"', $zero);
        $over = $this->render('<x-ispa::rating-summary :average="4" :count="10" :distribution="[5 => 50]" />');
        $this->assertStringContainsString('--pct: 1"', $over);
    }

    public function test_rating_summary_filterable_rows_are_pressed_buttons(): void
    {
        $dom = $this->dom($this->render('<x-ispa::rating-summary :average="4" :count="10" :filterable="true" :model-value="4" />'));
        $buttons = $dom->query('//button[@data-part="row"]');
        $this->assertSame(5, $buttons->length);
        $this->assertSame('false', $buttons->item(0)->getAttribute('aria-pressed'));
        $this->assertSame('true', $buttons->item(1)->getAttribute('aria-pressed'));
        $this->assertSame('pick(4)', $buttons->item(1)->getAttribute('x-on:click'));
        $this->assertStringContainsString('ispaRatingSummary', $this->root($this->render('<x-ispa::rating-summary :average="4" :count="10" :filterable="true" />'))->getAttribute('x-data'));
    }

    public function test_rating_summary_json_ld_rules(): void
    {
        $this->assertStringNotContainsString('ld+json', $this->render('<x-ispa::rating-summary :average="4" :count="10" :json-ld="true" />'));
        $this->assertStringNotContainsString('ld+json', $this->render('<x-ispa::rating-summary :average="4" :count="0" :json-ld="true" :item-reviewed="[\'name\' => \'Acme\']" />'));
        $html = $this->render('<x-ispa::rating-summary :average="4.6" :count="100" :json-ld="true" :item-reviewed="[\'name\' => \'Acme</script>\']" />');
        $this->assertStringContainsString('"@type":"AggregateRating"', $html);
        $this->assertStringContainsString('"reviewCount":100', $html);
        $this->assertStringNotContainsString('Acme</script>', $html);
    }

    public function test_command_palette_renders_groups_in_first_seen_order_with_options(): void
    {
        $items = "[['id' => 'home', 'label' => 'Home', 'group' => 'Pages'], ['id' => 'bill', 'label' => 'Billing', 'group' => 'Account', 'keywords' => ['invoice', 'payment']], ['id' => 'train', 'label' => 'Đào tạo', 'group' => 'Pages', 'hint' => 'Training'], ['id' => 'out', 'label' => 'Sign out', 'href' => '/logout']]";
        $html = $this->render('<x-ispa::command-palette :items="'.$items.'" />');
        $dom = $this->dom($html);
        $groups = $dom->query('//*[@data-part="group"]');
        $this->assertSame(['Pages', 'Account', ''], array_map(fn ($g) => $g->getAttribute('data-group'), iterator_to_array($groups)));
        $this->assertSame(4, $dom->query('//*[@role="option"]')->length);
        $this->assertSame('invoice|payment', $dom->query('//*[@data-id="bill"]')->item(0)->getAttribute('data-keywords'));
        $this->assertSame('/logout', $dom->query('//*[@data-id="out"]')->item(0)->getAttribute('data-href'));
        $this->assertSame('Training', trim($dom->query('//*[@data-id="train"]//*[@data-part="hint"]')->item(0)->textContent));
        $this->assertSame('combobox', $dom->query('//input')->item(0)->getAttribute('role'));
        $this->assertSame($dom->query('//*[@role="listbox"]')->item(0)->getAttribute('id'), $dom->query('//input')->item(0)->getAttribute('aria-controls'));
    }

    public function test_command_palette_empty_items_shows_the_empty_text_and_reads_hotkey(): void
    {
        $dom = $this->dom($this->render('<x-ispa::command-palette hotkey="" />'));
        $this->assertFalse($dom->query('//*[@data-part="empty"]')->item(0)->hasAttribute('hidden'));
        $this->assertSame('No results', trim($dom->query('//*[@data-part="empty"]')->item(0)->textContent));
        $this->assertTrue($dom->query('//*[@role="listbox"]')->item(0)->hasAttribute('hidden'));
        $this->assertStringContainsString('\\u0022hotkey\\u0022:\\u0022\\u0022', $this->root($this->render('<x-ispa::command-palette hotkey="" />'))->getAttribute('x-data'));
    }

    public function test_command_palette_open_and_junk_items(): void
    {
        $root = $this->root($this->render('<x-ispa::command-palette :open="true" :items="[1, null, [\'label\' => \'ok\']]" />'));
        $this->assertStringContainsString('open()', $root->getAttribute('x-init'));
        $dom = $this->dom($this->render('<x-ispa::command-palette :items="[1, null, [\'label\' => \'ok\']]" />'));
        $this->assertSame(1, $dom->query('//*[@role="option"]')->length);
    }

    private const COMPARE = ':plans="[[\'id\' => \'free\', \'name\' => \'Free\', \'price\' => 0], [\'id\' => \'pro\', \'name\' => \'Pro\', \'price\' => 29, \'highlight\' => true, \'seatPrice\' => 5, \'ctaLabel\' => \'Buy\', \'ctaHref\' => \'/buy\'], [\'id\' => \'ent\', \'name\' => \'Enterprise\', \'price\' => null, \'priceLabel\' => \'Contact us\']]" '
        .':features="[[\'id\' => \'p\', \'label\' => \'Projects\', \'group\' => \'Basics\'], [\'id\' => \'s\', \'label\' => \'Support\', \'group\' => \'Basics\'], [\'id\' => \'sso\', \'label\' => \'SSO\', \'group\' => \'Security\']]" '
        .':values="[\'p\' => [\'free\' => \'3\', \'pro\' => \'30\', \'ent\' => \'Unlimited\'], \'s\' => [\'free\' => true, \'pro\' => true, \'ent\' => true], \'sso\' => [\'ent\' => true]]"';

    public function test_plan_compare_table_structure_and_sr_only_values(): void
    {
        $dom = $this->dom($this->render('<x-ispa::plan-compare '.self::COMPARE.' />'));
        $this->assertSame(3, $dom->query('//thead/tr/th[@scope="col"]')->length);
        $this->assertSame(3, $dom->query('//tbody//th[@scope="row"]')->length);
        $this->assertSame(['Basics', 'Security'], array_map(fn ($n) => trim($n->textContent), iterator_to_array($dom->query('//th[@scope="rowgroup"]'))));
        $this->assertSame('Included', trim($dom->query('//tbody/tr[@data-part="row"][2]//*[contains(@class,"sr-only")]')->item(0)->textContent));
        $this->assertSame('Not included', trim($dom->query('//tbody/tr[@data-part="row"][3]//*[contains(@class,"sr-only")]')->item(0)->textContent));
        $this->assertSame('region', $dom->query('//*[@aria-label="Compare plans"]')->item(0)->getAttribute('role'));
        $this->assertSame('0', $dom->query('//*[@aria-label="Compare plans"]')->item(0)->getAttribute('tabindex'));
        $this->assertSame(1, $dom->query('//*[@data-highlight="true"]')->length);
        $this->assertStringContainsString('$29', $this->render('<x-ispa::plan-compare '.self::COMPARE.' />'));
        $this->assertStringContainsString('Contact us', $this->render('<x-ispa::plan-compare '.self::COMPARE.' />'));
    }

    public function test_plan_compare_marks_equal_rows_and_writes_every_row(): void
    {
        $dom = $this->dom($this->render('<x-ispa::plan-compare '.self::COMPARE.' :differences-only="true" />'));
        $same = array_map(fn ($tr) => $tr->getAttribute('data-same'), iterator_to_array($dom->query('//tr[@data-part="row"]')));
        $this->assertSame(['false', 'true', 'false'], $same);
        // The hide is the script's job: no row is hidden in the server markup.
        $this->assertSame(0, $dom->query('//tr[@hidden]')->length);
        $this->assertTrue($dom->query('//input[@type="checkbox"]')->item(0)->hasAttribute('checked'));
    }

    public function test_plan_compare_seat_totals(): void
    {
        $none = $this->dom($this->render('<x-ispa::plan-compare '.self::COMPARE.' />'));
        $this->assertSame(0, $none->query('//input[@type="number"]')->length);
        $this->assertSame(0, $none->query('//tfoot')->length);
        $dom = $this->dom($this->render('<x-ispa::plan-compare '.self::COMPARE.' :seats="4" />'));
        $this->assertSame('4', $dom->query('//input[@type="number"]')->item(0)->getAttribute('value'));
        $totals = array_map(fn ($td) => trim($td->textContent), iterator_to_array($dom->query('//td[@data-part="total"]')));
        $this->assertSame(['$0', '$49', 'Contact us'], $totals);
        $this->assertSame('29', $dom->query('//td[@data-part="total"]')->item(1)->getAttribute('data-price'));
        $this->assertSame('5', $dom->query('//td[@data-part="total"]')->item(1)->getAttribute('data-seat-price'));
        $this->assertStringNotContainsString('NaN', $this->render('<x-ispa::plan-compare '.self::COMPARE.' seats="junk" />'));
    }

    public function test_otp_input_is_one_real_input_over_decorative_cells(): void
    {
        $dom = $this->dom($this->render('<x-ispa::otp-input name="code" model-value="12" />'));
        $this->assertSame(1, $dom->query('//input')->length);
        $input = $dom->query('//input')->item(0);
        $this->assertSame('one-time-code', $input->getAttribute('autocomplete'));
        $this->assertSame('numeric', $input->getAttribute('inputmode'));
        $this->assertSame('6', $input->getAttribute('maxlength'));
        $this->assertSame('code', $input->getAttribute('name'));
        $this->assertSame('12', $input->getAttribute('value'));
        $this->assertSame('Verification code', $input->getAttribute('aria-label'));
        $cells = $dom->query('//*[@data-part="cell"]');
        $this->assertSame(6, $cells->length);
        $this->assertSame('true', $cells->item(0)->getAttribute('aria-hidden'));
        $this->assertSame('12', implode('', array_map(fn ($c) => trim($c->textContent), iterator_to_array($cells))));
    }

    public function test_otp_input_cleans_the_start_value_and_masks_cells_only(): void
    {
        $dom = $this->dom($this->render('<x-ispa::otp-input model-value="ab-12 cd34" kind="alphanumeric" :length="4" :masked="true" />'));
        $this->assertSame('AB12', $dom->query('//input')->item(0)->getAttribute('value'));
        $this->assertSame('text', $dom->query('//input')->item(0)->getAttribute('inputmode'));
        $this->assertSame('••••', implode('', array_map(fn ($c) => trim($c->textContent), iterator_to_array($dom->query('//*[@data-part="cell"]')))));
        $numeric = $this->dom($this->render('<x-ispa::otp-input model-value="1a2b" />'));
        $this->assertSame('12', $numeric->query('//input')->item(0)->getAttribute('value'));
    }

    public function test_otp_input_flags_and_wiring(): void
    {
        $html = $this->render('<x-ispa::otp-input :invalid="true" :disabled="true" />');
        $dom = $this->dom($html);
        $input = $dom->query('//input')->item(0);
        $this->assertSame('true', $input->getAttribute('aria-invalid'));
        $this->assertTrue($input->hasAttribute('disabled'));
        $this->assertSame('onPaste($event)', $input->getAttribute('x-on:paste'));
        $this->assertStringContainsString('ispaOtp', $this->root($html)->getAttribute('x-data'));
        $this->assertSame(0, $this->dom($this->render('<x-ispa::otp-input :length="0" />'))->query('//*[@data-part="cell"]')->length);
    }

    public function test_back_to_top_starts_hidden_and_out_of_reach_until_the_script_shows_it(): void
    {
        $button = $this->root($this->render('<x-ispa::back-to-top />'));
        $this->assertSame('button', $button->tagName);
        $this->assertSame('button', $button->getAttribute('type'));
        $this->assertSame('Back to top', $button->getAttribute('aria-label'));
        $this->assertSame('hidden', $button->getAttribute('data-state'));
        $this->assertSame('-1', $button->getAttribute('tabindex'));
        $this->assertSame('true', $button->getAttribute('aria-hidden'));
        $this->assertStringContainsString('end-4', $button->getAttribute('class'));
        $this->assertStringContainsString('ispaBackToTop(', $button->getAttribute('x-data'));
        $this->assertStringContainsString('400', $button->getAttribute('x-data'));
    }

    public function test_back_to_top_options_label_position_threshold_and_ring(): void
    {
        $html = $this->render('<x-ispa::back-to-top position="start" label="Lên đầu trang" :threshold="900" progress />');
        $button = $this->root($html);
        $this->assertSame('Lên đầu trang', $button->getAttribute('aria-label'));
        $this->assertStringContainsString('start-4', $button->getAttribute('class'));
        $this->assertStringContainsString('bottom-[calc(1rem+var(--ispa-float-offset-start,0px))]', $button->getAttribute('class'));
        $this->assertStringContainsString('bottom-[calc(1rem+var(--ispa-float-offset-end,0px))]', $this->root($this->render('<x-ispa::back-to-top />'))->getAttribute('class'));
        $this->assertStringContainsString('900', $button->getAttribute('x-data'));
        $this->assertSame(1, $this->dom($html)->query('//*[@data-part="ring-bar"]')->length);
        $this->assertSame(0, $this->dom($this->render('<x-ispa::back-to-top />'))->query('//*[@data-part="ring"]')->length);
    }

    public function test_reading_progress_is_a_decorative_empty_bar_until_the_script_fills_it(): void
    {
        $html = $this->render('<x-ispa::reading-progress />');
        $root = $this->root($html);
        $this->assertSame('true', $root->getAttribute('aria-hidden'));
        $this->assertStringContainsString('top-0', $root->getAttribute('class'));
        $this->assertStringContainsString('ispaReadingProgress(', $root->getAttribute('x-data'));
        $bar = $this->dom($html)->query('//*[@data-part="bar"]')->item(0);
        $this->assertStringContainsString('scaleX(0)', $bar->getAttribute('style'));
        $this->assertStringContainsString('bg-primary', $bar->getAttribute('class'));
    }

    public function test_reading_progress_options_position_color_and_target(): void
    {
        $html = $this->render('<x-ispa::reading-progress position="bottom" color="success" target="#post" />');
        $this->assertStringContainsString('bottom-0', $this->root($html)->getAttribute('class'));
        $this->assertStringNotContainsString('top-0', $this->root($html)->getAttribute('class'));
        $this->assertStringContainsString('#post', $this->root($html)->getAttribute('x-data'));
        $this->assertStringContainsString('bg-success', $this->dom($html)->query('//*[@data-part="bar"]')->item(0)->getAttribute('class'));
        $unknown = $this->render('<x-ispa::reading-progress color="pink" />');
        $this->assertStringContainsString('bg-primary', $this->dom($unknown)->query('//*[@data-part="bar"]')->item(0)->getAttribute('class'));
    }

    public function test_sticky_header_is_a_plain_sticky_header_until_the_script_runs(): void
    {
        $root = $this->root($this->render('<x-ispa::sticky-header>Site</x-ispa::sticky-header>'));
        $this->assertSame('header', $root->tagName);
        $this->assertSame('top', $root->getAttribute('data-state'));
        $this->assertSame('Site', trim($root->textContent));
        $this->assertStringContainsString('sticky top-0', $root->getAttribute('class'));
        $this->assertStringContainsString('not-data-[state=top]:shadow-md', $root->getAttribute('class'));
        $this->assertStringContainsString('ispaStickyHeader(', $root->getAttribute('x-data'));
    }

    public function test_sticky_header_options_tag_offset_hide_and_elevate(): void
    {
        $root = $this->root($this->render('<x-ispa::sticky-header as="nav" :offset="200" :hide="false" :elevate="false">Site</x-ispa::sticky-header>'));
        $this->assertSame('nav', $root->tagName);
        $this->assertStringContainsString('200', $root->getAttribute('x-data'));
        $this->assertStringContainsString('false', $root->getAttribute('x-data'));
        $this->assertStringNotContainsString('shadow', $root->getAttribute('class'));
        $this->assertSame('header', $this->root($this->render('<x-ispa::sticky-header as="a b">Site</x-ispa::sticky-header>'))->tagName);
    }

    public function test_password_strength_starts_empty_with_the_five_rules_and_the_level_words_for_the_script(): void
    {
        $html = $this->render('<x-ispa::password-strength for="pw" id="pw-hint" />');
        $root = $this->root($html);
        $dom = $this->dom($html);
        $this->assertSame('pw-hint', $root->getAttribute('id'));
        $this->assertSame('0', $root->getAttribute('data-level'));
        $xData = $root->getAttribute('x-data');
        $this->assertStringContainsString('ispaPasswordStrength(', $xData);
        $this->assertStringContainsString('for', $xData);
        $this->assertStringContainsString('pw', $xData);
        $this->assertStringContainsString('Weak', $xData);
        $this->assertStringContainsString('Strong', $xData);
        $level = $dom->query('//*[@data-part="level"]')->item(0);
        $this->assertSame('polite', $level->getAttribute('aria-live'));
        $this->assertSame('', trim($level->textContent));
        $this->assertSame('Password strength', trim($dom->query('//*[@data-part="label"]')->item(0)->textContent));
        $this->assertSame(4, $dom->query('//*[@data-part="fill"]')->length);
        $this->assertSame('true', $dom->query('//*[@data-part="meter"]')->item(0)->getAttribute('aria-hidden'));
        $rules = $dom->query('//*[@data-part="rule"]');
        $this->assertSame(5, $rules->length);
        $this->assertSame('length', $rules->item(0)->getAttribute('data-rule'));
        $this->assertSame('false', $rules->item(0)->getAttribute('data-met'));
        $this->assertStringContainsString('At least 8 characters', $rules->item(0)->textContent);
        $this->assertStringContainsString('not met', $rules->item(0)->textContent);
    }

    public function test_password_strength_min_length_rules_and_vietnamese_strings(): void
    {
        $html = $this->render('<x-ispa::password-strength for="pw" :min-length="12" :rules="[\'length\', \'symbol\', \'nope\']" />');
        $dom = $this->dom($html);
        $rules = $dom->query('//*[@data-part="rule"]');
        $this->assertSame(2, $rules->length);
        $this->assertSame('symbol', $rules->item(1)->getAttribute('data-rule'));
        $this->assertStringContainsString('At least 12 characters', $rules->item(0)->textContent);
        $this->assertStringContainsString('12', $this->root($html)->getAttribute('x-data'));

        app()->setLocale('vi');
        $vi = $this->render('<x-ispa::password-strength for="pw" />');
        $this->assertStringContainsString('Ít nhất 8 ký tự', $vi);
        $this->assertStringContainsString('Yếu', $this->letters($this->root($vi)->getAttribute('x-data')));
    }

    public function test_compare_slider_is_a_static_half_and_half_split_until_the_script_runs(): void
    {
        $html = $this->render('<x-ispa::compare-slider :before="[\'src\' => \'/b.jpg\', \'alt\' => \'Room before\']" :after="[\'src\' => \'/a.jpg\', \'alt\' => \'Room after\']" ratio="16/9" />');
        $root = $this->root($html);
        $dom = $this->dom($html);
        $this->assertSame('ltr', $root->getAttribute('dir'));
        $this->assertStringContainsString('aspect-ratio: 16/9', $root->getAttribute('style'));
        $this->assertStringContainsString('--pos: 50%', $root->getAttribute('style'));
        $this->assertStringContainsString('ispaCompareSlider(', $root->getAttribute('x-data'));
        $images = $dom->query('//img');
        $this->assertSame(2, $images->length);
        foreach ($images as $image) {
            $this->assertSame('lazy', $image->getAttribute('loading'));
            $this->assertSame('async', $image->getAttribute('decoding'));
            $this->assertSame('16', $image->getAttribute('width'));
            $this->assertSame('9', $image->getAttribute('height'));
        }
        $this->assertSame('Room before', $dom->query('//img[@src="/b.jpg"]')->item(0)->getAttribute('alt'));
        $this->assertSame('Room after', $dom->query('//img[@src="/a.jpg"]')->item(0)->getAttribute('alt'));
        $this->assertStringContainsString('clip-path: inset(0 calc(100% - var(--pos)) 0 0)', $dom->query('//img[@src="/b.jpg"]')->item(0)->getAttribute('style'));
        $range = $dom->query('//input[@type="range"]')->item(0);
        $this->assertSame('0', $range->getAttribute('min'));
        $this->assertSame('100', $range->getAttribute('max'));
        $this->assertSame('1', $range->getAttribute('step'));
        $this->assertSame('50', $range->getAttribute('value'));
        $this->assertSame('Comparison position', $range->getAttribute('aria-label'));
        $this->assertSame('50%', $range->getAttribute('aria-valuetext'));
        $this->assertTrue($range->hasAttribute('hidden'));
        $this->assertSame(['Before', 'After'], array_map(fn ($chip) => trim($chip->textContent), iterator_to_array($dom->query('//*[@data-part="chip"]'))));
    }

    public function test_compare_slider_clamps_the_value_and_takes_labels(): void
    {
        $over = $this->render('<x-ispa::compare-slider ratio="4/3" :model-value="150" before-label="Trước" after-label="Sau" label="So sánh" />');
        $this->assertStringContainsString('--pos: 100%', $this->root($over)->getAttribute('style'));
        $this->assertSame('100', $this->dom($over)->query('//input')->item(0)->getAttribute('value'));
        $this->assertSame('So sánh', $this->dom($over)->query('//input')->item(0)->getAttribute('aria-label'));
        $this->assertSame(['Trước', 'Sau'], array_map(fn ($chip) => trim($chip->textContent), iterator_to_array($this->dom($over)->query('//*[@data-part="chip"]'))));
        $this->assertStringContainsString('--pos: 0%', $this->root($this->render('<x-ispa::compare-slider ratio="4/3" :model-value="-3" />'))->getAttribute('style'));
        $this->assertStringContainsString('--pos: 50%', $this->root($this->render('<x-ispa::compare-slider ratio="4/3" model-value="abc" />'))->getAttribute('style'));
        $this->assertStringContainsString('--pos: 30%', $this->root($this->render('<x-ispa::compare-slider ratio="4/3" model-value="30" />'))->getAttribute('style'));
    }

    public function test_compare_slider_throws_without_a_ratio(): void
    {
        // Laravel wraps what a view throws in a ViewException; the original is its previous exception.
        try {
            $this->render('<x-ispa::compare-slider />');
            $this->fail('the view rendered without a ratio');
        } catch (\Throwable $e) {
            $original = $e;
            while ($original->getPrevious() !== null) {
                $original = $original->getPrevious();
            }
            $this->assertInstanceOf(\InvalidArgumentException::class, $original);
            $this->assertStringContainsString('compare-slider needs a ratio', $original->getMessage());
        }
    }

    public function test_compare_slider_has_its_chips_and_label_in_vietnamese(): void
    {
        app()->setLocale('vi');
        $html = $this->render('<x-ispa::compare-slider ratio="16/9" />');
        $this->assertStringContainsString('Trước', $html);
        $this->assertStringContainsString('Vị trí so sánh', $html);
    }

    /** The text of each element with a `data-part`, for the usage meter. */
    private function usageParts(string $html, string $part): array
    {
        return array_map(fn ($node) => trim($node->textContent), iterator_to_array($this->dom($html)->query('//*[@data-part="'.$part.'"]')));
    }

    private function usageWidths(string $html): array
    {
        return array_map(fn ($node) => $node->getAttribute('style'), iterator_to_array($this->dom($html)->query('//*[@data-part="segment"]')));
    }

    public function test_usage_meter_is_a_meter_named_by_its_title_with_the_used_text(): void
    {
        $html = $this->render('<x-ispa::usage-meter :segments="[[\'label\' => \'Photos\', \'value\' => 20], [\'label\' => \'Documents\', \'value\' => 10, \'color\' => \'info\']]" :max="100" label="Storage" unit="GB" locale="en" />');
        $dom = $this->dom($html);
        $meter = $dom->query('//*[@role="meter"]')->item(0);
        $this->assertSame('30', $meter->getAttribute('aria-valuenow'));
        $this->assertSame('0', $meter->getAttribute('aria-valuemin'));
        $this->assertSame('100', $meter->getAttribute('aria-valuemax'));
        $this->assertSame('30 GB of 100 GB used', $meter->getAttribute('aria-valuetext'));
        $title = $dom->query('//*[@data-part="label"]')->item(0);
        $this->assertSame('Storage', trim($title->textContent));
        $this->assertSame($title->getAttribute('id'), $meter->getAttribute('aria-labelledby'));
        $this->assertSame(['30 GB of 100 GB used'], $this->usageParts($html, 'used'));
        $this->assertSame(['Photos', 'Documents'], $this->usageParts($html, 'legend-label'));
        $this->assertSame(['20 GB', '10 GB'], $this->usageParts($html, 'legend-value'));
        $this->assertSame(['width: 20%', 'width: 10%'], $this->usageWidths($html));
        $this->assertSame('normal', $this->root($html)->getAttribute('data-state'));
        $this->assertSame(0, $dom->query('//*[@data-part="status"]')->length);
        $this->assertStringContainsString('bg-info', $dom->query('//*[@data-part="segment"]')->item(1)->getAttribute('class'));
        $this->assertStringContainsString('expressive:animate-grow-x', $dom->query('//*[@data-part="segment"]')->item(0)->getAttribute('class'));
    }

    public function test_usage_meter_without_a_label_is_named_by_the_used_text(): void
    {
        $dom = $this->dom($this->render('<x-ispa::usage-meter :segments="[[\'label\' => \'A\', \'value\' => 1]]" :max="10" />'));
        $used = $dom->query('//*[@data-part="used"]')->item(0);
        $this->assertSame($used->getAttribute('id'), $dom->query('//*[@role="meter"]')->item(0)->getAttribute('aria-labelledby'));
    }

    public function test_usage_meter_warns_from_warn_at_and_is_danger_at_the_limit_with_words_and_an_icon(): void
    {
        $warning = $this->render('<x-ispa::usage-meter :segments="[[\'label\' => \'A\', \'value\' => 80]]" :max="100" locale="en" />');
        $this->assertSame('warning', $this->root($warning)->getAttribute('data-state'));
        $this->assertSame(['Almost at the limit'], $this->usageParts($warning, 'status'));
        $this->assertSame(1, $this->dom($warning)->query('//*[@data-part="status"]//svg')->length);
        $this->assertSame('80 of 100 used. Almost at the limit', $this->dom($warning)->query('//*[@role="meter"]')->item(0)->getAttribute('aria-valuetext'));
        $this->assertStringContainsString('bg-warning', $this->dom($warning)->query('//*[@data-part="segment"]')->item(0)->getAttribute('class'));

        $this->assertSame('warning', $this->root($this->render('<x-ispa::usage-meter :segments="[[\'label\' => \'A\', \'value\' => 50]]" :max="100" :warn-at="0.5" />'))->getAttribute('data-state'));
        $this->assertSame('normal', $this->root($this->render('<x-ispa::usage-meter :segments="[[\'label\' => \'A\', \'value\' => 90]]" :max="100" :warn-at="0.95" />'))->getAttribute('data-state'));

        $danger = $this->render('<x-ispa::usage-meter :segments="[[\'label\' => \'A\', \'value\' => 100]]" :max="100" />');
        $this->assertSame('danger', $this->root($danger)->getAttribute('data-state'));
        $this->assertSame(['Limit reached'], $this->usageParts($danger, 'status'));
        $this->assertStringContainsString('bg-danger', $this->dom($danger)->query('//*[@data-part="segment"]')->item(0)->getAttribute('class'));
    }

    public function test_usage_meter_clamps_at_100_percent_and_never_divides_by_zero(): void
    {
        $over = $this->render('<x-ispa::usage-meter :segments="[[\'label\' => \'A\', \'value\' => 90], [\'label\' => \'B\', \'value\' => 60]]" :max="100" />');
        $this->assertSame('danger', $this->root($over)->getAttribute('data-state'));
        $sum = array_sum(array_map(fn ($style) => (float) str_replace(['width: ', '%'], '', $style), $this->usageWidths($over)));
        $this->assertEqualsWithDelta(100, $sum, 0.1);
        $this->assertSame('100', $this->dom($over)->query('//*[@role="meter"]')->item(0)->getAttribute('aria-valuenow'));

        $empty = $this->render('<x-ispa::usage-meter :segments="[]" :max="0" />');
        $this->assertSame('normal', $this->root($empty)->getAttribute('data-state'));
        $this->assertSame(0, $this->dom($empty)->query('//*[@data-part="segment"]')->length);
        $this->assertSame(0, $this->dom($empty)->query('//*[@data-part="legend"]')->length);

        $noLimit = $this->render('<x-ispa::usage-meter :segments="[[\'label\' => \'A\', \'value\' => 5]]" :max="0" />');
        $this->assertSame('danger', $this->root($noLimit)->getAttribute('data-state'));
        $this->assertSame(['width: 100%'], $this->usageWidths($noLimit));
        $this->assertSame('0', $this->dom($noLimit)->query('//*[@role="meter"]')->item(0)->getAttribute('aria-valuenow'));
        $this->assertStringNotContainsString('NaN', $noLimit);
    }

    public function test_usage_meter_ignores_values_that_are_not_numbers_or_are_negative(): void
    {
        $html = $this->render('<x-ispa::usage-meter :segments="$segments" :max="100" />', ['segments' => [['label' => 'A', 'value' => 'x'], ['label' => 'B', 'value' => -5], ['label' => 'C', 'value' => 10], null, 3]]);
        $this->assertSame('10', $this->dom($html)->query('//*[@role="meter"]')->item(0)->getAttribute('aria-valuenow'));
        $this->assertSame(3, $this->dom($html)->query('//*[@data-part="segment"]')->length);
        $this->assertStringNotContainsString('NaN', $html);
    }

    public function test_usage_meter_formats_numbers_for_the_locale_and_speaks_vietnamese(): void
    {
        $html = $this->render('<x-ispa::usage-meter :segments="[[\'label\' => \'A\', \'value\' => 1234.5]]" :max="5000" locale="vi" />');
        $this->assertStringContainsString('1.234,5', $this->usageParts($html, 'used')[0]);
        app()->setLocale('vi');
        $this->assertStringContainsString('Đã dùng', $this->render('<x-ispa::usage-meter :segments="[]" :max="10" />'));
    }

    public function test_backdrop_is_a_decorative_layer_with_a_grid_and_two_beams_by_default(): void
    {
        $html = $this->render('<x-ispa::backdrop />');
        $root = $this->root($html);
        $this->assertSame('true', $root->getAttribute('aria-hidden'));
        $this->assertSame('grid', $root->getAttribute('data-variant'));
        foreach (['pointer-events-none', 'absolute', 'inset-0', '-z-10', 'overflow-hidden'] as $class) {
            $this->assertStringContainsString($class, $root->getAttribute('class'));
        }
        $dom = $this->dom($html);
        $this->assertStringContainsString('linear-gradient', $dom->query('//*[@data-part="pattern"]')->item(0)->getAttribute('class'));
        $this->assertStringContainsString('ellipse_at_center', $dom->query('//*[@data-part="layer"]')->item(0)->getAttribute('class'));
        $this->assertSame(2, $dom->query('//*[@data-part="beam"]')->length);
        $this->assertSame(0, $dom->query('//*[@data-part="blob"]')->length);
        $this->assertSame('', trim($root->textContent));
        $this->assertSame(0, $dom->query('//canvas')->length);
        $beam = $dom->query('//*[@data-part="beam"]')->item(0)->getAttribute('class');
        foreach (['hidden', 'expressive:block', 'expressive:animate-beam'] as $class) {
            $this->assertContains($class, explode(' ', $beam));
        }
    }

    public function test_backdrop_variants_fade_and_color(): void
    {
        $dots = $this->dom($this->render('<x-ispa::backdrop variant="dots" />'));
        $this->assertStringContainsString('radial-gradient', $dots->query('//*[@data-part="pattern"]')->item(0)->getAttribute('class'));
        $this->assertSame(0, $dots->query('//*[@data-part="beam"]')->length);

        $aurora = $this->dom($this->render('<x-ispa::backdrop variant="aurora" color="primary" />'));
        $this->assertSame(3, $aurora->query('//*[@data-part="blob"]')->length);
        $this->assertSame(0, $aurora->query('//*[@data-part="pattern"]')->length);
        $blob = $aurora->query('//*[@data-part="blob"]')->item(0)->getAttribute('class');
        $this->assertStringContainsString('blur-3xl', $blob);
        $this->assertStringContainsString('bg-primary', $blob);
        $this->assertStringContainsString('expressive:animate-aurora', $blob);

        $layer = fn (string $fade) => $this->dom($this->render("<x-ispa::backdrop fade=\"{$fade}\" />"))->query('//*[@data-part="layer"]')->item(0)->getAttribute('class');
        $this->assertStringNotContainsString('mask-image', $layer('none'));
        $this->assertStringContainsString('to_bottom', $layer('bottom'));
        $this->assertStringContainsString('ellipse_at_center', $layer('radial'));

        $pattern = fn (string $color) => $this->dom($this->render("<x-ispa::backdrop color=\"{$color}\" />"))->query('//*[@data-part="pattern"]')->item(0)->getAttribute('class');
        $this->assertStringContainsString('--color-primary', $pattern('primary'));
        $this->assertStringContainsString('--color-border', $pattern('neutral'));
    }

    public function test_backdrop_falls_back_to_the_defaults_for_unknown_values(): void
    {
        $html = $this->render('<x-ispa::backdrop variant="stars" fade="diagonal" color="pink" />');
        $this->assertSame('grid', $this->root($html)->getAttribute('data-variant'));
        $this->assertStringContainsString('ellipse_at_center', $this->dom($html)->query('//*[@data-part="layer"]')->item(0)->getAttribute('class'));
        $this->assertStringContainsString('--color-border', $this->dom($html)->query('//*[@data-part="pattern"]')->item(0)->getAttribute('class'));
    }

    public function test_countdown_is_a_named_timer_with_dashes_in_every_box_and_never_the_time_left(): void
    {
        $html = $this->render('<x-ispa::countdown to="2099-03-01T00:00:00+07:00" />');
        $root = $this->root($html);
        $this->assertSame('timer', $root->getAttribute('role'));
        $this->assertSame('Countdown', $root->getAttribute('aria-label'));
        $this->assertSame('running', $root->getAttribute('data-state'));
        $this->assertStringContainsString('ispaCountdown(', $root->getAttribute('x-data'));
        $dom = $this->dom($html);
        $this->assertSame(4, $dom->query('//*[@data-part="unit"]')->length);
        $this->assertSame(['Days', 'Hours', 'Minutes', 'Seconds'], array_map(fn ($n) => $n->textContent, iterator_to_array($dom->query('//*[@data-part="unit-label"]'))));
        $this->assertSame(4, $dom->query('//*[@data-part="value"]//span[normalize-space()="--"]')->length);
        $this->assertSame('true', $dom->query('//*[@data-part="unit"]/..')->item(0)->getAttribute('aria-hidden'));
        $this->assertSame('', trim($dom->query('//*[@data-part="summary"]')->item(0)->textContent));
        $this->assertSame('Ended', trim($dom->query('//*[@data-part="ended"]')->item(0)->textContent));
        $this->assertStringContainsString('display: none', $dom->query('//*[@data-part="ended"]')->item(0)->getAttribute('style'));
        $this->assertStringContainsString('{time} left', $root->getAttribute('data-labels'));
    }

    public function test_countdown_flip_look_draws_a_card_with_digits_and_keeps_the_accessible_text(): void
    {
        $html = $this->render('<x-ispa::countdown to="2099-03-01T00:00:00+07:00" look="flip" />');
        $dom = $this->dom($html);
        $this->assertSame('flip', $this->root($html)->getAttribute('data-look'));
        $this->assertSame(4, $dom->query('//*[@data-part="unit"]/*[@data-part="value"]')->length);
        $this->assertStringContainsString('expressive:animate-flip', $html);
        // The cards stay hidden from assistive technology, beside the same summary as the default look.
        $this->assertSame('true', $dom->query('//*[@data-part="unit"]/..')->item(0)->getAttribute('aria-hidden'));
        $this->assertSame(1, $dom->query('//*[@data-part="summary"]')->length);
        $this->assertSame(4, $dom->query('//*[@data-part="value"]//span[normalize-space()="--"]')->length);
        $this->assertStringNotContainsString('animate-flip', $this->render('<x-ispa::countdown to="2099-03-01T00:00:00+07:00" />'));
    }

    public function test_countdown_writes_the_target_as_a_time_element_and_passes_epoch_ms_to_the_script(): void
    {
        $html = $this->render('<x-ispa::countdown to="2099-03-01T00:00:00+07:00" />');
        $time = $this->dom($html)->query('//time')->item(0);
        $this->assertSame('2099-02-28T17:00:00.000Z', $time->getAttribute('datetime'));
        $this->assertStringContainsString('2099', $time->textContent);
        $this->assertStringContainsString('4075981200000', $this->root($html)->getAttribute('x-data'));
        $this->assertSame(0, $this->dom($this->render('<x-ispa::countdown to="2099-03-01T00:00:00+07:00" :show-date="false" />'))->query('//time')->length);
    }

    public function test_countdown_takes_epoch_ms_a_date_object_units_and_a_label(): void
    {
        $this->assertStringContainsString('4075981200000', $this->root($this->render('<x-ispa::countdown :to="4075981200000" />'))->getAttribute('x-data'));
        $this->assertStringContainsString('4075981200000', $this->root($this->render('<x-ispa::countdown :to="$date" />', ['date' => new \DateTimeImmutable('2099-03-01T00:00:00+07:00')]))->getAttribute('x-data'));
        $html = $this->render('<x-ispa::countdown to="2099-03-01T00:00:00+07:00" :units="[\'minutes\', \'hours\']" label="Sale ends" />');
        $this->assertSame('Sale ends', $this->root($html)->getAttribute('aria-label'));
        $this->assertSame(['Hours', 'Minutes'], array_map(fn ($n) => $n->textContent, iterator_to_array($this->dom($html)->query('//*[@data-part="unit-label"]'))));
    }

    public function test_countdown_throws_for_a_target_that_is_not_a_time(): void
    {
        foreach (['', 'soon', 'not a date at all'] as $bad) {
            try {
                $this->render('<x-ispa::countdown :to="$to" />', ['to' => $bad]);
                $this->fail("no exception for '{$bad}'");
            } catch (\Throwable $e) {
                while ($e->getPrevious() !== null) {
                    $e = $e->getPrevious();
                }
                $this->assertInstanceOf(\InvalidArgumentException::class, $e, $bad);
            }
        }
    }

    public function test_countdown_words_follow_the_app_language(): void
    {
        app()->setLocale('vi');
        $html = $this->render('<x-ispa::countdown to="2099-03-01T00:00:00+07:00" />');
        $this->assertSame('Đếm ngược', $this->root($html)->getAttribute('aria-label'));
        $this->assertSame('Còn {time}', json_decode($this->root($html)->getAttribute('data-labels'), true)['left']);
        $this->assertStringContainsString('Ngày', $html);
    }

    public function test_save_status_idle_is_empty_but_keeps_its_live_region(): void
    {
        $html = $this->render('<x-ispa::save-status id="draft" />');
        $root = $this->root($html);
        $this->assertSame('idle', $root->getAttribute('data-state'));
        $this->assertSame('draft', $root->getAttribute('id'));
        $this->assertStringContainsString('ispaSaveStatus(', $root->getAttribute('x-data'));
        $dom = $this->dom($html);
        $this->assertSame(1, $dom->query('//*[@role="status"]')->length);
        $this->assertSame('', trim($dom->query('//*[@role="status"]')->item(0)->textContent));
        foreach ($dom->query('//*[@data-part="icon"] | //*[@data-part="saving"] | //*[@data-part="retry"]') as $part) {
            $this->assertStringContainsString('display: none', $part->getAttribute('style'));
        }
    }

    public function test_save_status_states_write_their_text_and_show_only_their_parts(): void
    {
        $saving = $this->dom($this->render('<x-ispa::save-status state="saving" />'));
        $this->assertSame('Saving…', trim($saving->query('//*[@data-part="saving"]')->item(0)->textContent));
        $this->assertSame('true', $saving->query('//*[@data-part="saving"]')->item(0)->getAttribute('aria-hidden'));
        $this->assertSame('', $saving->query('//*[@data-part="saving"]')->item(0)->getAttribute('style'));
        $this->assertSame('', trim($saving->query('//*[@role="status"]')->item(0)->textContent));

        $saved = $this->dom($this->render('<x-ispa::save-status state="saved" saved-at="2027-01-01T12:00:00Z" />'));
        $this->assertSame('Saved', trim($saved->query('//*[@role="status"]')->item(0)->textContent));

        $error = $this->dom($this->render('<x-ispa::save-status state="error" />'));
        $this->assertSame('Could not save', trim($error->query('//*[@role="status"]')->item(0)->textContent));
        $this->assertSame('Retry', trim($error->query('//button[@data-part="retry"]')->item(0)->textContent));
        $this->assertSame('button', $error->query('//*[@data-part="retry"]')->item(0)->getAttribute('type'));
        $this->assertSame('', $error->query('//*[@data-part="retry"]')->item(0)->getAttribute('style'));
        $this->assertSame(1, $error->query('//*[@role="status" or @aria-live]')->length);
    }

    public function test_save_status_unknown_state_falls_back_to_idle_and_words_follow_the_language(): void
    {
        $this->assertSame('idle', $this->root($this->render('<x-ispa::save-status state="boom" />'))->getAttribute('data-state'));
        app()->setLocale('vi');
        $html = $this->render('<x-ispa::save-status state="error" />');
        $this->assertStringContainsString('Không lưu được', $html);
        $this->assertStringContainsString('Thử lại', $html);
    }

    public function test_qr_code_writes_an_empty_square_of_the_final_size_and_the_value_for_no_script(): void
    {
        $html = $this->render('<x-ispa::qr-code value="https://example.com/ve/1" :size="200" />');
        $root = $this->root($html);
        $dom = $this->dom($html);
        $this->assertStringContainsString('ispaQrCode(', $root->getAttribute('x-data'));
        $this->assertStringContainsString('example.com', $root->getAttribute('x-data'));
        $this->assertStringContainsString('width: 200px', $dom->query('//*[@data-part="frame"]')->item(0)->getAttribute('style'));
        $this->assertStringContainsString('height: 200px', $dom->query('//*[@data-part="frame"]')->item(0)->getAttribute('style'));
        $svg = $dom->query('//svg')->item(0);
        $this->assertSame('img', $svg->getAttribute('role'));
        $this->assertSame('QR code', $svg->getAttribute('aria-label'));
        $this->assertSame('crispEdges', $svg->getAttribute('shape-rendering'));
        $this->assertSame(1, $dom->query('//svg/path')->length);
        $this->assertSame('', $dom->query('//svg/path')->item(0)->getAttribute('d'));
        $this->assertStringContainsString('text-base-900', $svg->getAttribute('class'));
        $this->assertStringContainsString('https://example.com/ve/1', $html);
        $this->assertSame(0, $dom->query('//button')->length);
        $this->assertSame(0, $dom->query('//img')->length);
    }

    public function test_qr_code_options_label_color_icon_and_download(): void
    {
        $html = $this->render('<x-ispa::qr-code value="https://example.com" label="Ticket link" color="primary" icon="/logo.png" ecc="L" download />');
        $dom = $this->dom($html);
        $this->assertSame('Ticket link', $dom->query('//svg')->item(0)->getAttribute('aria-label'));
        $this->assertStringContainsString('text-brand-700', $dom->query('//svg')->item(0)->getAttribute('class'));
        $this->assertSame('/logo.png', $dom->query('//img')->item(0)->getAttribute('src'));
        $this->assertSame('', $dom->query('//img')->item(0)->getAttribute('alt'));
        // An icon hides the middle of the code, so the error correction is forced to the highest level.
        $this->assertStringContainsString('"ecc":"H"', str_replace('\\u0022', '"', $this->root($html)->getAttribute('x-data')));
        $this->assertSame('Download', trim($dom->query('//button[@data-part="download"]')->item(0)->textContent));
        $this->assertSame('Ticket link', $dom->query('//svg')->item(0)->getAttribute('aria-label'));
    }

    public function test_qr_code_error_text_follows_the_language_and_the_value_is_escaped_for_no_script(): void
    {
        app()->setLocale('vi');
        $html = $this->render('<x-ispa::qr-code :value="$value" />', ['value' => '<b>"x"</b>']);
        $this->assertStringContainsString('Nội dung này quá dài để tạo mã QR', $html);
        $this->assertStringNotContainsString('<b>"x"</b>', $html);
        $this->assertSame('Mã QR', $this->dom($html)->query('//svg')->item(0)->getAttribute('aria-label'));
    }

    public function test_code_block_single_block_is_text_with_a_language_label_and_copy_button(): void
    {
        $dom = $this->dom($this->render('<x-ispa::code-block code=\'echo "hi" <b>\' language="bash" />'));
        $this->assertSame('bash', trim($dom->query('//*[@data-part="language"]')->item(0)->textContent));
        $this->assertSame(0, $dom->query('//*[@role="tablist" or @role="tab" or @role="tabpanel"]')->length);
        $this->assertSame('echo "hi" <b>', $dom->query('//pre/code')->item(0)->textContent);
        $this->assertSame(0, $dom->query('//pre//b')->length);
        $this->assertSame('0', $dom->query('//pre')->item(0)->getAttribute('tabindex'));
        $this->assertSame(1, $dom->query('//*[@data-part="header"]//button')->length);
        $this->assertSame(1, $dom->query('//*[@data-part="header"]')->length);
    }

    public function test_code_block_without_language_copy_or_tabs_has_no_header(): void
    {
        $dom = $this->dom($this->render('<x-ispa::code-block code="x" :copy="false" />'));
        $this->assertSame(0, $dom->query('//*[@data-part="header"]')->length);
        $this->assertSame('x', $dom->query('//pre')->item(0)->textContent);
    }

    public function test_code_block_tabs_put_every_panel_in_one_cell_and_expose_only_the_first(): void
    {
        $html = $this->render('<x-ispa::code-block :items="[[\'label\' => \'npm\', \'code\' => \'npm i\'], [\'label\' => \'pnpm\', \'code\' => \'pnpm add\'], [\'label\' => \'yarn\', \'code\' => \'yarn add\']]" group="pm" language="bash" />');
        $dom = $this->dom($html);
        $root = $this->root($html);
        $this->assertStringContainsString('ispaCodeBlock(', $root->getAttribute('x-data'));
        $this->assertStringContainsString('pm', $root->getAttribute('x-data'));
        $tabs = iterator_to_array($dom->query('//*[@role="tab"]'));
        $this->assertSame(['true:0', 'false:-1', 'false:-1'], array_map(fn ($t) => $t->getAttribute('aria-selected').':'.$t->getAttribute('tabindex'), $tabs));
        $this->assertSame('bash', $dom->query('//*[@role="tablist"]')->item(0)->getAttribute('aria-label'));
        $panels = iterator_to_array($dom->query('//*[@role="tabpanel"]'));
        $this->assertCount(3, $panels);
        foreach ($panels as $i => $panel) {
            $this->assertContains('[grid-area:1/1]', explode(' ', $panel->getAttribute('class')));
            $this->assertSame($i !== 0, in_array('invisible', explode(' ', $panel->getAttribute('class')), true));
            $this->assertSame($i === 0 ? '' : 'true', $panel->getAttribute('aria-hidden'));
            $this->assertSame($tabs[$i]->getAttribute('id'), $panel->getAttribute('aria-labelledby'));
            $this->assertSame($panel->getAttribute('id'), $tabs[$i]->getAttribute('aria-controls'));
        }
        $this->assertSame('npm i', $panels[0]->textContent);
    }

    public function test_code_block_copy_button_points_at_the_panel_that_is_shown(): void
    {
        $html = $this->render('<x-ispa::code-block :items="[[\'label\' => \'a\', \'code\' => \'one\']]" />');
        $id = $this->root($html)->getAttribute('id');
        $this->assertNotSame('', $id);
        $this->assertStringContainsString('ispaCopyButton(', $html);
        // The selector travels as JSON in x-data, so its quotes are escaped; the parts are still there.
        $this->assertStringContainsString('#'.$id.' [data-part=', $html);
        $this->assertStringContainsString(':not([aria-hidden=', $html);
    }

    public function test_code_block_wrap_a_panel_slot_and_the_language_of_the_page(): void
    {
        $dom = $this->dom($this->render('<x-ispa::code-block code="a long line" wrap />'));
        $classes = explode(' ', $dom->query('//pre')->item(0)->getAttribute('class'));
        $this->assertContains('whitespace-pre-wrap', $classes);
        $this->assertNotContains('overflow-x-auto', $classes);

        $slot = $this->dom($this->render('<x-ispa::code-block :items="[[\'label\' => \'a\', \'code\' => \'one\'], [\'label\' => \'b\', \'code\' => \'two\']]" :copy="false"><x-slot:panel-1><i data-hl>marked</i></x-slot:panel-1></x-ispa::code-block>'));
        $this->assertSame('one', $slot->query('//*[@role="tabpanel"]')->item(0)->textContent);
        $this->assertSame('marked', $slot->query('//*[@role="tabpanel"][2]//i[@data-hl]')->item(0)->textContent);

        app()->setLocale('vi');
        $this->assertStringContainsString('aria-label="Đoạn mã"', $this->render('<x-ispa::code-block :items="[[\'label\' => \'a\', \'code\' => \'one\']]" />'));
    }

    public function test_announcement_pill_is_one_link_with_a_chip_the_text_and_an_arrow(): void
    {
        $html = $this->render('<x-ispa::announcement-pill href="/releases" badge="New">Element 2026.12 is out</x-ispa::announcement-pill>');
        $dom = $this->dom($html);
        $root = $this->root($html);
        $this->assertSame('a', $root->tagName);
        $this->assertSame('/releases', $root->getAttribute('href'));
        $this->assertSame(1, $dom->query('//a')->length);
        $this->assertSame('New', trim($dom->query('//*[@data-part="badge"]')->item(0)->textContent));
        $this->assertSame('Element 2026.12 is out', trim($dom->query('//*[@data-part="text"]')->item(0)->textContent));
        $this->assertSame('true', $dom->query('//*[@data-part="arrow"]')->item(0)->getAttribute('aria-hidden'));
        $this->assertSame('true', $dom->query('//*[@data-part="sheen"]')->item(0)->getAttribute('aria-hidden'));
        $classes = explode(' ', $dom->query('//*[@data-part="text"]')->item(0)->getAttribute('class'));
        $this->assertContains('truncate', $classes);
        $this->assertContains('min-w-0', $classes);
        $this->assertSame('', $root->getAttribute('title'));
        $this->assertContains('rtl:-scale-x-100', explode(' ', $dom->query('//*[@data-part="arrow"]')->item(0)->getAttribute('class')));
    }

    public function test_announcement_pill_without_a_badge_has_no_chip_and_neutral_changes_the_colours(): void
    {
        $this->assertSame(0, $this->dom($this->render('<x-ispa::announcement-pill href="/x">Text</x-ispa::announcement-pill>'))->query('//*[@data-part="badge"]')->length);
        $primary = explode(' ', $this->root($this->render('<x-ispa::announcement-pill href="/x">Text</x-ispa::announcement-pill>'))->getAttribute('class'));
        $neutral = explode(' ', $this->root($this->render('<x-ispa::announcement-pill href="/x" tone="neutral">Text</x-ispa::announcement-pill>'))->getAttribute('class'));
        $this->assertContains('bg-primary-soft', $primary);
        $this->assertContains('bg-surface', $neutral);
        $this->assertNotContains('bg-primary-soft', $neutral);
    }

    public function test_announcement_pill_measures_its_text_in_the_browser_for_the_title(): void
    {
        $root = $this->root($this->render('<x-ispa::announcement-pill href="/x">Text</x-ispa::announcement-pill>'));
        $this->assertStringContainsString('scrollWidth > el.clientWidth', $root->getAttribute('x-init'));
        $this->assertSame('full || null', $root->getAttribute('x-bind:title'));
        $this->assertStringContainsString('Bản mới', $this->render('<x-ispa::announcement-pill href="/x">Bản mới</x-ispa::announcement-pill>'));
    }

    public function test_announcement_pill_needs_an_href(): void
    {
        try {
            $this->render('<x-ispa::announcement-pill>Text</x-ispa::announcement-pill>');
            $this->fail('the pill rendered without an href');
        } catch (\Throwable $e) {
            while ($e->getPrevious() !== null) {
                $e = $e->getPrevious();
            }
            $this->assertInstanceOf(\InvalidArgumentException::class, $e);
            $this->assertSame('announcement-pill needs href', $e->getMessage());
        }
    }

    public function test_theme_switch_segmented_is_a_radiogroup_with_three_named_options_on_system(): void
    {
        $html = $this->render('<x-ispa::theme-switch />');
        $dom = $this->dom($html);
        $root = $this->root($html);
        $this->assertSame('radiogroup', $root->getAttribute('role'));
        $this->assertSame('Theme', $root->getAttribute('aria-label'));
        $this->assertStringContainsString('ispaThemeSwitch(', $root->getAttribute('x-data'));
        $radios = iterator_to_array($dom->query('//*[@role="radio"]'));
        $this->assertSame(['Light', 'Dark', 'System'], array_map(fn ($r) => $r->getAttribute('aria-label'), $radios));
        $this->assertSame(['Light', 'Dark', 'System'], array_map(fn ($r) => $r->getAttribute('title'), $radios));
        $this->assertSame(['false:-1', 'false:-1', 'true:0'], array_map(fn ($r) => $r->getAttribute('aria-checked').':'.$r->getAttribute('tabindex'), $radios));
        foreach ($radios as $radio) {
            $this->assertSame('true', $dom->query('.//svg', $radio)->item(0)->getAttribute('aria-hidden'));
        }
    }

    public function test_theme_switch_toggle_is_one_pressable_button_and_words_follow_the_language(): void
    {
        $html = $this->render('<x-ispa::theme-switch variant="toggle" label="Giao diện" />');
        $root = $this->root($html);
        $this->assertSame('button', $root->tagName);
        $this->assertSame('false', $root->getAttribute('aria-pressed'));
        $this->assertSame('Giao diện: Dark', $root->getAttribute('aria-label'));
        $this->assertStringContainsString('toggle($el)', $root->getAttribute('x-on:click'));
        $this->assertSame(0, $this->dom($html)->query('//*[@role="radiogroup"]')->length);

        app()->setLocale('vi');
        $vi = $this->render('<x-ispa::theme-switch />');
        $this->assertStringContainsString('aria-label="Sáng"', $vi);
        $this->assertStringContainsString('aria-label="Tối"', $vi);
        $this->assertStringContainsString('aria-label="Theo thiết bị"', $vi);
        $this->assertStringContainsString('aria-label="Giao diện"', $vi);
    }

    public function test_theme_head_is_a_small_inline_script_that_only_sets_data_theme(): void
    {
        $html = $this->render('<x-ispa::theme-head />');
        $this->assertSame(1, preg_match('#^<script>(.*)</script>$#s', $html, $match));
        $this->assertLessThan(400, strlen($match[1]));
        $this->assertStringContainsString("localStorage.getItem('ispa.theme')", $match[1]);
        $this->assertStringContainsString('prefers-color-scheme: dark', $match[1]);
        $this->assertStringContainsString("setAttribute('data-theme'", $match[1]);
        $this->assertStringNotContainsString('nonce', $html);
        $this->assertStringContainsString('<script nonce="abc123">', $this->render('<x-ispa::theme-head nonce="abc123" />'));
    }

    public function test_network_status_is_a_status_element_with_the_bar_hidden_until_the_script_shows_it(): void
    {
        $html = $this->render('<x-ispa::network-status />');
        $dom = $this->dom($html);
        $root = $this->root($html);
        $this->assertSame('status', $root->getAttribute('role'));
        $this->assertSame('online', $root->getAttribute('data-state'));
        $this->assertStringContainsString('ispaNetworkStatus(', $root->getAttribute('x-data'));
        $bar = $dom->query('//*[@data-part="bar"]')->item(0);
        $this->assertTrue($bar->hasAttribute('hidden'));
        $this->assertContains('bottom-[calc(1rem+env(safe-area-inset-bottom))]', explode(' ', $bar->getAttribute('class')));
        $this->assertSame(['You are offline. Changes may not be saved.', 'Back online'], array_map(fn ($n) => trim($n->textContent), iterator_to_array($dom->query('//*[@data-part="message"]'))));
        $this->assertSame('true', $dom->query('//*[@data-part="dot"]')->item(0)->getAttribute('aria-hidden'));
        $this->assertSame(0, $dom->query('//a | //button | //*[@tabindex]')->length);
    }

    public function test_network_status_placement_top_and_the_texts_follow_the_language(): void
    {
        $top = $this->dom($this->render('<x-ispa::network-status placement="top" />'))->query('//*[@data-part="bar"]')->item(0);
        $this->assertContains('top-4', explode(' ', $top->getAttribute('class')));
        $this->assertStringNotContainsString('safe-area', $top->getAttribute('class'));

        app()->setLocale('vi');
        $vi = $this->render('<x-ispa::network-status />');
        $this->assertStringContainsString('Bạn đang ngoại tuyến. Thay đổi có thể chưa được lưu.', $vi);
        $this->assertStringContainsString('Đã có mạng trở lại', $vi);
    }

    public function test_read_more_cuts_the_text_with_the_button_hidden_and_its_row_reserved(): void
    {
        $html = $this->render('<x-ispa::read-more :lines="4">A long text.</x-ispa::read-more>');
        $dom = $this->dom($html);
        $root = $this->root($html);
        $this->assertSame('collapsed', $root->getAttribute('data-state'));
        $this->assertStringContainsString('ispaReadMore(', $root->getAttribute('x-data'));
        $body = $dom->query('//*[@data-part="body"]')->item(0);
        $this->assertSame('A long text.', trim($body->textContent));
        $this->assertContains('line-clamp-[var(--lines)]', explode(' ', $body->getAttribute('class')));
        $this->assertContains('overflow-hidden', explode(' ', $body->getAttribute('class')));
        $this->assertSame('--lines: 4', $body->getAttribute('style'));
        $row = $dom->query('//*[@data-part="row"]')->item(0);
        $this->assertSame('false', $row->getAttribute('data-measured'));
        $this->assertContains('data-[measured=false]:min-h-9', explode(' ', $row->getAttribute('class')));
        $button = $dom->query('//button')->item(0);
        $this->assertTrue($button->hasAttribute('hidden'));
        $this->assertSame('false', $button->getAttribute('aria-expanded'));
        $this->assertSame($body->getAttribute('id'), $button->getAttribute('aria-controls'));
        $this->assertSame(['Read more', 'Show less'], array_map(fn ($n) => trim($n->textContent), iterator_to_array($dom->query('//button/span'))));
    }

    public function test_read_more_shows_the_whole_text_without_javascript_and_follows_the_language(): void
    {
        $html = $this->render('<x-ispa::read-more>Text</x-ispa::read-more>');
        $id = $this->dom($html)->query('//*[@data-part="body"]')->item(0)->getAttribute('id');
        $this->assertStringContainsString("<noscript><style>#{$id}{display:block;-webkit-line-clamp:unset;overflow:visible}</style></noscript>", $html);
        $this->assertStringContainsString('--lines: 3', $html);

        app()->setLocale('vi');
        $vi = $this->render('<x-ispa::read-more>Nội dung</x-ispa::read-more>');
        $this->assertStringContainsString('Xem thêm', $vi);
        $this->assertStringContainsString('Thu gọn', $vi);
        $own = $this->render('<x-ispa::read-more more-label="Đọc tiếp" less-label="Ẩn bớt">Nội dung</x-ispa::read-more>');
        $this->assertStringContainsString('Đọc tiếp', $own);
        $this->assertStringContainsString('Ẩn bớt', $own);
    }

    public function test_editable_text_shows_the_text_with_the_pencil_and_a_hidden_editor(): void
    {
        $html = $this->render('<x-ispa::editable-text label="Project name" model-value="Spring campaign" :maxlength="40" placeholder="Name" />');
        $dom = $this->dom($html);
        $root = $this->root($html);
        $this->assertSame('display', $root->getAttribute('data-state'));
        $this->assertStringContainsString('ispaEditableText(', $root->getAttribute('x-data'));
        $this->assertSame('Spring campaign', trim($dom->query('//*[@data-part="text"]')->item(0)->textContent));
        $this->assertSame('span', $dom->query('//*[@data-part="text"]')->item(0)->tagName);
        $pencil = $dom->query('//*[@data-part="edit"]')->item(0);
        $this->assertSame('Edit Project name', $pencil->getAttribute('aria-label'));
        $this->assertTrue($pencil->hasAttribute('hidden'), 'without JavaScript the pencil would do nothing');
        $this->assertTrue($dom->query('//*[@data-part="editor"]')->item(0)->hasAttribute('hidden'));
        $input = $dom->query('//input')->item(0);
        $this->assertSame('Project name', $input->getAttribute('aria-label'));
        $this->assertSame('40', $input->getAttribute('maxlength'));
        $this->assertSame('Name', $input->getAttribute('placeholder'));
        $this->assertSame(['Save', 'Cancel'], array_map(fn ($b) => $b->getAttribute('aria-label'), iterator_to_array($dom->query('//*[@data-part="editor"]//button'))));
        $error = $dom->query('//*[@data-part="error"]')->item(0);
        $this->assertSame('alert', $error->getAttribute('role'));
        $this->assertTrue($error->hasAttribute('hidden'));
        $labels = json_decode($root->getAttribute('data-labels'), true);
        $this->assertSame('This field cannot be empty', $labels['required']);
    }

    public function test_editable_text_uses_the_chosen_element_the_placeholder_and_the_language(): void
    {
        $empty = $this->dom($this->render('<x-ispa::editable-text label="Title" model-value="" placeholder="Untitled" as="h2" />'));
        $text = $empty->query('//*[@data-part="text"]')->item(0);
        $this->assertSame('h2', $text->tagName);
        $this->assertSame('Untitled', trim($text->textContent));
        $this->assertSame('true', $text->getAttribute('data-empty'));
        $this->assertSame('span', $this->dom($this->render('<x-ispa::editable-text label="T" as="script" />'))->query('//*[@data-part="text"]')->item(0)->tagName);

        app()->setLocale('vi');
        $vi = $this->render('<x-ispa::editable-text label="Tên dự án" model-value="Chiến dịch" />');
        $this->assertStringContainsString('aria-label="Sửa Tên dự án"', $vi);
        $this->assertStringContainsString('aria-label="Lưu"', $vi);
        $this->assertStringContainsString('aria-label="Hủy"', $vi);
        $this->assertStringContainsString('Bạn chưa nhập nội dung', $vi);
    }

    public function test_editable_text_needs_a_label(): void
    {
        $this->expectException(\Throwable::class);
        $this->expectExceptionMessage('editable-text needs a `label`');
        $this->render('<x-ispa::editable-text model-value="A" />');
    }

    public function test_editable_text_escapes_the_label_and_the_text(): void
    {
        $attack = '<script>alert(1)</script>"\'><img src=x onerror=alert(2)>';
        $html = $this->render('<x-ispa::editable-text :label="$t" :model-value="$t" :placeholder="$t" />', ['t' => $attack]);
        $this->assertSame(0, $this->dom($html)->query('//script | //img | //*[@onerror]')->length);
    }

    public function test_share_button_is_a_details_with_the_share_links_in_the_markup(): void
    {
        $html = $this->render('<x-ispa::share-button url="https://example.com/a b" :title="$title" />', ['title' => 'Spring & sale']);
        $dom = $this->dom($html);
        $root = $this->root($html);
        $this->assertSame('details', $root->tagName);
        $this->assertFalse($root->hasAttribute('open'));
        $this->assertStringContainsString('ispaShareButton(', $root->getAttribute('x-data'));
        $this->assertSame('Share', trim($dom->query('//summary')->item(0)->textContent));
        $links = iterator_to_array($dom->query('//*[@data-part="menu"]//a'));
        $this->assertSame(['facebook', 'x', 'linkedin', 'email'], array_map(fn ($a) => $a->getAttribute('data-target'), $links));
        $this->assertSame(['Facebook', 'X', 'LinkedIn', 'Email'], array_map(fn ($a) => trim($a->textContent), $links));
        $this->assertSame('https://www.facebook.com/sharer/sharer.php?u='.rawurlencode('https://example.com/a b'), $links[0]->getAttribute('href'));
        $this->assertStringContainsString('text='.rawurlencode('Spring & sale'), $links[1]->getAttribute('href'));
        $this->assertStringStartsWith('mailto:?subject=', $links[3]->getAttribute('href'));
        foreach (array_slice($links, 0, 3) as $link) {
            $this->assertSame('_blank', $link->getAttribute('target'));
            $this->assertSame('noopener noreferrer', $link->getAttribute('rel'));
        }
        $this->assertFalse($links[3]->hasAttribute('target'));
        $this->assertSame(1, $dom->query('//*[@data-part="menu"]//*[contains(@class, "i-copy-button")]')->length);
        $this->assertSame('Copy link', trim($dom->query('//*[contains(@class, "i-copy-button")]//button')->item(0)->textContent));
    }

    public function test_share_button_takes_the_current_page_chosen_targets_and_no_copy_item(): void
    {
        $this->get('/');
        $html = $this->render('<x-ispa::share-button :targets="[\'email\', \'x\', \'zalo\', \'x\', 3]" :copy="false" />');
        $dom = $this->dom($html);
        $this->assertSame(['email', 'x'], array_map(fn ($a) => $a->getAttribute('data-target'), iterator_to_array($dom->query('//*[@data-part="menu"]//a'))));
        $this->assertSame(0, $dom->query('//*[contains(@class, "i-copy-button")]')->length);
        $this->assertStringContainsString(rawurlencode(url()->current()), $html);
    }

    public function test_share_button_words_follow_the_language_and_the_page_text_is_escaped(): void
    {
        app()->setLocale('vi');
        $vi = $this->render('<x-ispa::share-button url="https://example.com" />');
        $this->assertStringContainsString('Chia sẻ', $vi);
        $this->assertStringContainsString('Sao chép liên kết', $vi);
        $this->assertStringContainsString('Đã sao chép liên kết', $vi);

        $attack = '<script>alert(1)</script>"\'><img src=x onerror=alert(2)>';
        $html = $this->render('<x-ispa::share-button :url="$t" :title="$t" :label="$t" />', ['t' => $attack]);
        $this->assertSame(0, $this->dom($html)->query('//script | //img | //*[@onerror]')->length);
    }

    public function test_float_button_is_a_fixed_stack_of_named_round_buttons_in_the_markup(): void
    {
        $html = $this->render('<x-ispa::float-button :items="$items" />', ['items' => [
            ['label' => 'Call us', 'href' => 'tel:+84900000000', 'icon' => 'check', 'tone' => 'primary'],
            ['label' => 'Chat', 'icon' => 'arrow-up'],
            ['label' => 'Email', 'href' => 'mailto:hi@example.com', 'path' => 'M4 4h16v16H4z', 'tone' => 'success'],
        ]]);
        $dom = $this->dom($html);
        $root = $this->root($html);
        $classes = explode(' ', $root->getAttribute('class'));
        foreach (['fixed', 'bottom-[calc(1rem+env(safe-area-inset-bottom))]', 'end-4', 'z-40'] as $class) {
            $this->assertContains($class, $classes, $class);
        }
        $this->assertStringContainsString('ispaFloatButton(', $root->getAttribute('x-data'));
        $items = iterator_to_array($dom->query('//*[@data-part="item"]'));
        $this->assertSame(['a', 'button', 'a'], array_map(fn ($i) => $i->tagName, $items));
        $this->assertSame(['Call us', 'Chat', 'Email'], array_map(fn ($i) => $i->getAttribute('aria-label'), $items));
        $this->assertSame(['Call us', 'Chat', 'Email'], array_map(fn ($i) => $i->getAttribute('title'), $items));
        $this->assertSame('tel:+84900000000', $items[0]->getAttribute('href'));
        $this->assertSame('button', $items[1]->getAttribute('type'));
        foreach ($items as $item) {
            $this->assertContains('size-12', explode(' ', $item->getAttribute('class')));
        }
        $this->assertSame('M4 4h16v16H4z', $dom->query('.//path', $items[2])->item(0)->getAttribute('d'));
        $this->assertSame(0, $dom->query('//*[@data-part="trigger"]')->length);
        $this->assertSame(['--i: 0', '--i: 1', '--i: 2'], array_map(fn ($li) => $li->getAttribute('style'), iterator_to_array($dom->query('//li'))));
        $this->assertFalse($dom->query('//*[@data-part="list"]')->item(0)->hasAttribute('inert'), 'without JavaScript the buttons stay reachable');
    }

    public function test_float_button_group_has_the_main_button_and_position_start_and_drops_script_links(): void
    {
        $html = $this->render('<x-ispa::float-button group position="start" label="Liên hệ" :items="$items" />', ['items' => [
            ['label' => 'Bad', 'href' => 'javascript:alert(1)', 'icon' => 'check'],
            'not an item',
            ['label' => 'Chat', 'href' => '/chat'],
        ]]);
        $dom = $this->dom($html);
        $this->assertContains('start-4', explode(' ', $this->root($html)->getAttribute('class')));
        $main = $dom->query('//*[@data-part="trigger"]')->item(0);
        $this->assertSame('Liên hệ', $main->getAttribute('aria-label'));
        $this->assertSame('false', $main->getAttribute('aria-expanded'));
        $this->assertSame($dom->query('//*[@data-part="list"]')->item(0)->getAttribute('id'), $main->getAttribute('aria-controls'));
        $this->assertTrue($main->hasAttribute('hidden'), 'without JavaScript the main button does nothing');
        $items = iterator_to_array($dom->query('//*[@data-part="item"]'));
        $this->assertSame(['button', 'a'], array_map(fn ($i) => $i->tagName, $items));
        $this->assertStringNotContainsString('javascript:', $html);
    }

    public function test_float_button_words_follow_the_language_and_the_labels_are_escaped(): void
    {
        app()->setLocale('vi');
        $vi = $this->render('<x-ispa::float-button group :items="[[\'label\' => \'Gọi\', \'icon\' => \'check\']]" />');
        $this->assertStringContainsString('aria-label="Liên hệ"', $vi);
        $this->assertStringContainsString("'Đóng'", $this->letters($vi));

        $attack = '<script>alert(1)</script>"\'><img src=x onerror=alert(2)>';
        $html = $this->render('<x-ispa::float-button :items="[[\'label\' => $t, \'href\' => $t, \'icon\' => $t, \'path\' => $t]]" :label="$t" group />', ['t' => $attack]);
        $this->assertSame(0, $this->dom($html)->query('//script | //img | //*[@onerror]')->length);
    }

    public function test_countdown_reads_digits_as_epoch_ms_and_refuses_free_text(): void
    {
        $this->assertStringContainsString('1798761600000', $this->render('<x-ispa::countdown to="1798761600000" />'));

        $this->expectException(\Illuminate\View\ViewException::class);
        $this->render('<x-ispa::countdown to="next friday" />');
    }

    public function test_code_block_copies_the_code_of_the_item_and_not_a_custom_panel(): void
    {
        $dom = $this->dom($this->render('<x-ispa::code-block code="npm i"><x-slot:panel-0><span>$ </span>npm i</x-slot:panel-0></x-ispa::code-block>'));
        $source = $dom->query('//*[@data-part="panel"]//*[@data-copy]')->item(0);

        $this->assertSame('npm i', $source->textContent);
        $this->assertTrue($source->hasAttribute('hidden'));
    }

    public function test_palette_and_lightbox_drop_an_address_that_runs_code(): void
    {
        $palette = $this->dom($this->render('<x-ispa::command-palette :items="$i" />', ['i' => [['id' => 'bad', 'label' => 'Bad', 'href' => 'javascript:alert(1)'], ['id' => 'ok', 'label' => 'Ok', 'href' => '/posts']]]));
        $this->assertSame(['/posts'], array_map(fn ($el) => $el->getAttribute('data-href'), iterator_to_array($palette->query('//*[@data-href]'))));
        $box = $this->dom($this->render('<x-ispa::lightbox :items="$i" />', ['i' => [['src' => 'data:image/png;base64,AA', 'alt' => 'A'], ['src' => 'data:text/html,x', 'alt' => 'B']]]));
        // A picture keeps its link, so the keyboard reaches it; another `data:` address does not.
        $this->assertSame('data:image/png;base64,AA', $box->query('//a')->item(0)->getAttribute('href'));
        $this->assertFalse($box->query('//a')->item(1)->hasAttribute('href'));
        $this->assertSame('data:text/html,x', $box->query('//a')->item(1)->getAttribute('data-src'));
    }

    public function test_banner_with_model_value_false_stays_closed(): void
    {
        $this->assertStringContainsString('open', $this->root($this->render('<x-ispa::banner :model-value="false">Hi</x-ispa::banner>'))->getAttribute('x-data'));
        $this->assertStringNotContainsString('open', $this->root($this->render('<x-ispa::banner>Hi</x-ispa::banner>'))->getAttribute('x-data'));
    }

    public function test_action_bar_marks_a_message_of_the_page(): void
    {
        $this->assertTrue($this->root($this->render('<x-ispa::action-bar variant="bulk"><b>3 posts</b></x-ispa::action-bar>'))->hasAttribute('data-own-message'));
        $this->assertFalse($this->root($this->render('<x-ispa::action-bar variant="bulk" :count="3" />'))->hasAttribute('data-own-message'));
    }

    /** `primary` in the dark theme is too close to a card for a thing without text: a chosen control and a bar take the lighter `mark`. */
    public function test_a_chosen_control_and_a_bar_take_the_colour_that_shows_in_the_dark(): void
    {
        foreach ([
            '<x-ispa::checkbox name="a" />' => 'checked:bg-primary-mark',
            '<x-ispa::radio name="a" value="1" />' => 'checked:inset-ring-primary-mark',
            '<x-ispa::progress :percent="40" />' => 'bg-primary-mark',
            '<x-ispa::spin />' => 'text-primary-mark',
        ] as $tag => $class) {
            $this->assertStringContainsString($class, $this->render($tag), $tag);
        }
    }
}
