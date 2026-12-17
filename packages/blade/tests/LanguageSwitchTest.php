<?php

namespace IspaTech\Element\Blade\Tests;

class LanguageSwitchTest extends TestCase
{
    private const ITEMS = [
        ['code' => 'vi', 'label' => 'Tiếng Việt', 'href' => '/vi/gioi-thieu', 'current' => true],
        ['code' => 'en', 'label' => 'English', 'href' => '/en/about'],
        ['code' => 'fr', 'label' => 'Français', 'href' => '/fr/a-propos'],
    ];

    public function test_list_is_a_labelled_navigation_with_a_link_for_each_language_but_the_current_one(): void
    {
        $html = $this->render('<x-ispa::language-switch :items="$items" />', ['items' => self::ITEMS]);
        $dom = $this->dom($html);
        $root = $this->root($html);

        $this->assertSame('nav', $root->tagName);
        $this->assertSame('Language', $root->getAttribute('aria-label'));
        $this->assertSame('', $root->getAttribute('x-data'));
        $this->assertSame(3, $dom->query('//li')->length);
        $links = iterator_to_array($dom->query('//a'));
        $this->assertSame(['/en/about', '/fr/a-propos'], array_map(fn ($a) => $a->getAttribute('href'), $links));
        $this->assertSame(['en', 'fr'], array_map(fn ($a) => $a->getAttribute('hreflang'), $links));
        $this->assertSame(['en', 'fr'], array_map(fn ($a) => $a->getAttribute('lang'), $links));
        $this->assertSame(['English', 'Français'], array_map(fn ($a) => trim($a->textContent), $links));
    }

    public function test_the_current_language_is_a_bold_span_with_aria_current(): void
    {
        $dom = $this->dom($this->render('<x-ispa::language-switch :items="$items" />', ['items' => self::ITEMS]));
        $current = $dom->query('//*[@aria-current="true"]');
        $this->assertSame(1, $current->length);
        $this->assertSame('span', $current->item(0)->tagName);
        $this->assertSame('Tiếng Việt', trim($current->item(0)->textContent));
        $this->assertContains('font-bold', explode(' ', $current->item(0)->getAttribute('class')));
        $this->assertSame(0, $dom->query('//a[contains(., "Tiếng Việt")]')->length);
    }

    public function test_label_and_the_page_language_name_the_navigation(): void
    {
        $this->assertSame('Ngôn ngữ', $this->root($this->render('<x-ispa::language-switch label="Ngôn ngữ" :items="$items" />', ['items' => self::ITEMS]))->getAttribute('aria-label'));
        $this->app->setLocale('vi');
        $this->assertSame('Ngôn ngữ', $this->root($this->render('<x-ispa::language-switch :items="$items" />', ['items' => self::ITEMS]))->getAttribute('aria-label'));
    }

    public function test_menu_is_a_dropdown_with_a_button_named_by_the_current_language(): void
    {
        $html = $this->render('<x-ispa::language-switch look="menu" :items="$items" />', ['items' => self::ITEMS]);
        $dom = $this->dom($html);
        $button = $dom->query('//button[@data-part="trigger"]')->item(0);

        $this->assertSame('button', $button->tagName);
        $this->assertSame('VI, Language: Tiếng Việt', $button->getAttribute('aria-label'));
        $this->assertSame('VI', trim($button->textContent));
        $this->assertSame(1, $dom->query('//*[contains(@class, "i-dropdown")]')->length);
        $panel = $dom->query('//*[@data-part="panel"]')->item(0);
        $this->assertTrue($panel->hasAttribute('hidden'));
        $this->assertSame(1, $dom->query('//*[@data-part="panel"]//ul[@role="menu"]')->length);
        $items = iterator_to_array($dom->query('//*[@data-part="panel"]//*[@role="menuitem"]'));
        $this->assertSame(['span', 'a', 'a'], array_map(fn ($el) => $el->tagName, $items));
        $this->assertSame(['Tiếng Việt', 'English', 'Français'], array_map(fn ($el) => trim($el->textContent), $items));
        $this->assertSame('true', $items[0]->getAttribute('aria-current'));
        $this->assertSame('en', $items[1]->getAttribute('hreflang'));
        $this->assertSame('/en/about', $items[1]->getAttribute('href'));
    }

    public function test_items_that_are_not_languages_are_ignored_and_the_text_is_escaped(): void
    {
        $attack = '"><img src=x onerror=alert(1)>';
        foreach (['list', 'menu'] as $look) {
            $html = $this->render('<x-ispa::language-switch :look="$look" :items="$items" />', ['look' => $look, 'items' => [1, 'x', ['code' => 'en'], ['code' => 'en', 'label' => $attack, 'href' => $attack], ['code' => $attack, 'label' => 'A', 'href' => '/a']]]);
            $this->assertSame(0, $this->dom($html)->query('//*[@onerror] | //img')->length, $look);
        }
        $this->assertSame(0, $this->dom($this->render('<x-ispa::language-switch :items="[]" />'))->query('//li')->length);
    }
}
