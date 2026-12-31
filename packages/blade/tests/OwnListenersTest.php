<?php

namespace IspaTech\Element\Blade\Tests;

use PHPUnit\Framework\Attributes\DataProvider;

/** A page may listen to the event that a component listens to itself: HTML keeps one attribute per name, so both have to be in the tag under different names. */
class OwnListenersTest extends TestCase
{
    /** @return array<string, array{string, array<string, string>}> The tag with a place for the page's attributes, and the component's own listeners. */
    public static function components(): array
    {
        $dialog = ['cancel' => 'onCancel($event)', 'mousedown' => 'onMousedown($event)', 'click' => 'onClick($event)', 'ispa-dialog-open.window' => 'onRequest($event, true)', 'ispa-dialog-close.window' => 'onRequest($event, false)'];

        return [
            'modal' => ['<x-ispa::modal title="T" %s>x</x-ispa::modal>', $dialog],
            'drawer' => ['<x-ispa::drawer title="T" %s>x</x-ispa::drawer>', $dialog],
            'rate' => ['<x-ispa::rate name="stars" allow-clear %s />', ['pointerdown' => 'was = $event', 'click' => 'if (was']],
            'toast' => ['<x-ispa::toast %s />', ['focusin' => 'onFocusIn($event)']],
            'theme-switch' => ['<x-ispa::theme-switch variant="toggle" %s />', ['click' => 'toggle($el)']],
            'input' => ['<x-ispa::input name="q" type="search" allow-clear show-count %s />', ['input' => 'text = $event.target.value', 'keydown.enter' => 'send($el, text)']],
            'textarea' => ['<x-ispa::textarea name="q" show-count %s />', ['input' => 'text = $event.target.value']],
            'action-bar' => ['<x-ispa::action-bar %s />', ['ispa-action-bar.window' => 'update($event.detail)']],
            'back-to-top' => ['<x-ispa::back-to-top %s />', ['click' => 'go()']],
            'checkbox' => ['<x-ispa::checkbox name="all" indeterminate %s>All</x-ispa::checkbox>', ['change' => '$el.indeterminate = false']],
            'chip-group' => ['<x-ispa::chip-group name="topic" label="Topic" auto-submit :options="[[\'value\' => \'a\', \'label\' => \'A\']]" %s />', ['change' => 'requestSubmit()']],
            'command-palette' => ['<x-ispa::command-palette :items="[]" %s />', ['ispa-command-palette.window' => 'toggle($event.detail)']],
            'editable-text' => ['<x-ispa::editable-text model-value="A" label="Name" %s />', ['keydown.escape' => 'escape($event)']],
            'float-button' => ['<x-ispa::float-button :items="[[\'label\' => \'Call\', \'href\' => \'/call\', \'icon\' => \'phone\']]" %s />', ['keydown' => 'onKeydown($event)']],
            'otp-input' => ['<x-ispa::otp-input name="code" %s />', ['click' => "querySelector('input').focus()"]],
            'save-status' => ['<x-ispa::save-status %s />', ['ispa-save-status.window' => 'update($event.detail)']],
            'share-button' => ['<x-ispa::share-button url="https://example.com" title="T" %s />', ['keydown' => 'onKeydown($event)', 'focusout' => 'onFocusout($event)']],
            'toggle-button' => ['<x-ispa::toggle-button label="Like" icon="heart" %s />', ['click' => 'toggle()']],
        ];
    }

    /** @param array<string, string> $own */
    #[DataProvider('components')]
    public function test_a_listener_of_the_page_stands_beside_the_one_of_the_component(string $tag, array $own): void
    {
        foreach ($own as $event => $expression) {
            foreach (['x-on:', '@', 'both'] as $spelling) {
                $names = $spelling === 'both' ? ["x-on:{$event}", "@{$event}"] : [$spelling.$event];
                $page = implode(' ', array_map(fn (string $name, int $i): string => "{$name}=\"page{$i}()\"", $names, array_keys($names)));
                $html = $this->render(sprintf($tag, $page));

                // The start tag that has the page's listener.
                $this->assertSame(1, substr_count($html, 'page0()'), "{$page}: the page's listener is there once");
                $start = strrpos(substr($html, 0, strpos($html, 'page0()')), '<');
                preg_match_all('/\s((?:x-on:|@)[\w:.-]+)="([^"]*)"/', substr($html, $start, $this->endOfTag($html, $start) - $start), $found);
                $this->assertSame(array_unique($found[1]), $found[1], "{$page}: two attributes with one name, the browser drops the second");
                foreach ($names as $i => $name) {
                    $this->assertContains("page{$i}()", $found[2]);
                }
                $listeners = array_combine($found[1], array_map(fn (string $value): string => html_entity_decode($value, ENT_QUOTES), $found[2]));
                $mine = array_filter($listeners, fn (string $value, string $name): bool => str_contains($value, $expression) && rtrim(preg_replace('/^(x-on:|@)/', '', $name), '.') === $event, ARRAY_FILTER_USE_BOTH);
                $this->assertCount(1, $mine, "{$page}: the component's own listener is lost\n".print_r($listeners, true));
            }
        }
    }

    public function test_without_a_listener_of_the_page_the_markup_is_as_before(): void
    {
        $html = $this->render('<x-ispa::modal title="T">x</x-ispa::modal>');
        $this->assertStringContainsString('x-on:ispa-dialog-open.window="onRequest($event, true)"', $html);
        $this->assertStringNotContainsString(' @', $html);
    }

    public function test_x_init_of_the_page_stands_beside_the_one_of_the_component(): void
    {
        foreach (['<x-ispa::checkbox name="a" indeterminate x-init="page()">A</x-ispa::checkbox>' => 'indeterminate = true', '<x-ispa::command-palette :items="[]" open x-init="page()" />' => 'open()', '<x-ispa::announcement-pill href="/a" x-init="page()">A</x-ispa::announcement-pill>' => 'ResizeObserver'] as $tag => $own) {
            $html = str_replace('&#039;', "'", $this->render($tag));
            $this->assertStringContainsString('x-init="page()"', $html);
            $this->assertMatchesRegularExpression('/ x-init\.="[^"]*'.preg_quote($own, '/').'/', $html, $tag);
        }
    }

    /** The `>` that ends the tag and is not in a value. */
    private function endOfTag(string $html, int $start): int
    {
        preg_match('/<[^\s>]+(?:\s+[^\s=>]+(?:="[^"]*")?|\s)*\s*\/?>/', $html, $m, 0, $start);

        return $start + strlen($m[0] ?? substr($html, $start));
    }
}
