<?php

namespace IspaTech\Element\Blade\Tests;

/** The dialogs: modal and drawer. Their closed (and open) final state without JavaScript, ids, strings and the wiring. */
class DialogsTest extends TestCase
{
    private function dialog(string $html): \DOMElement
    {
        $el = $this->dom($html)->query('//dialog')->item(0);
        $this->assertInstanceOf(\DOMElement::class, $el, 'no <dialog> was rendered');

        return $el;
    }

    public function test_modal_renders_closed_without_javascript(): void
    {
        $html = $this->render('<x-ispa::modal title="Rename the tag">Body text</x-ispa::modal>');
        $dom = $this->dom($html);
        $dialog = $this->dialog($html);

        // Closed: no `open` attribute, so the browser shows nothing; and nothing is hidden by Alpine.
        $this->assertFalse($dialog->hasAttribute('open'));
        $this->assertStringNotContainsString('x-cloak', $html);
        $this->assertFalse($dialog->hasAttribute('hidden'));
        $this->assertSame('root', $dialog->getAttribute('data-part'));

        // The content is in the document and named by its title.
        $title = $dom->query('//*[@data-part="title"]')->item(0);
        $this->assertSame('Rename the tag', trim($title->textContent));
        $this->assertSame($title->getAttribute('id'), $dialog->getAttribute('aria-labelledby'));
        $this->assertStringContainsString('Body text', trim($dom->query('//*[@data-part="body"]')->item(0)->textContent));

        // The strings come from the lang files; both buttons are plain buttons.
        $this->assertSame('Cancel', trim($dom->query('//*[@data-part="cancel"]')->item(0)->textContent));
        $this->assertSame('OK', trim($dom->query('//*[@data-part="ok"]')->item(0)->textContent));
        $this->assertSame('Close', $dom->query('//*[@data-part="close"]')->item(0)->getAttribute('aria-label'));
        $this->assertSame('button', $dom->query('//*[@data-part="ok"]')->item(0)->getAttribute('type'));

        // The panel takes its default width as a style; the page can pass a number or any length.
        $this->assertStringContainsString('width: 520px', $dom->query('//*[@data-part="panel"]')->item(0)->getAttribute('style'));
        $wide = $this->render('<x-ispa::modal title="T" width="80%">x</x-ispa::modal>');
        $this->assertStringContainsString('width: 80vw', $this->dom($wide)->query('//*[@data-part="panel"]')->item(0)->getAttribute('style'));
    }

    public function test_modal_open_prop_renders_the_open_state(): void
    {
        $html = $this->render('<x-ispa::modal open title="Edit" ok-form="edit-form"><form id="edit-form" method="post" action="/save"><input name="name" value="Liturgy"></form></x-ispa::modal>');
        $dom = $this->dom($html);

        $this->assertTrue($this->dialog($html)->hasAttribute('open'));
        // OK submits the form in the body without JavaScript.
        $ok = $dom->query('//*[@data-part="ok"]')->item(0);
        $this->assertSame('submit', $ok->getAttribute('type'));
        $this->assertSame('edit-form', $ok->getAttribute('form'));
        $this->assertSame('Liturgy', $dom->query('//form[@id="edit-form"]/input[@name="name"]')->item(0)->getAttribute('value'));
    }

    public function test_opener_names_the_control_that_gets_the_focus_back(): void
    {
        foreach (['modal', 'drawer'] as $tag) {
            $data = fn (string $props) => $this->dom($this->render("<x-ispa::{$tag} title=\"T\" {$props}>x</x-ispa::{$tag}>"))->query('//dialog')->item(0)->getAttribute('x-data');
            $this->assertStringNotContainsString('opener', $data(''));
            $this->assertStringContainsString('"opener":"row-2"', $data('open opener="row-2"'));
        }
    }

    public function test_modal_options(): void
    {
        // No footer, no close button.
        $html = $this->render('<x-ispa::modal title="T" :footer="false" :closable="false">x</x-ispa::modal>');
        $dom = $this->dom($html);
        $this->assertSame(0, $dom->query('//*[@data-part="footer"]')->length);
        $this->assertSame(0, $dom->query('//*[@data-part="close"]')->length);

        // Own texts, a danger OK and a loading OK.
        $html = $this->render('<x-ispa::modal title="T" ok-text="Delete" cancel-text="Keep" ok-type="danger">x</x-ispa::modal>');
        $dom = $this->dom($html);
        $this->assertSame('Keep', trim($dom->query('//*[@data-part="cancel"]')->item(0)->textContent));
        $ok = $dom->query('//*[@data-part="ok"]')->item(0);
        $this->assertSame('Delete', trim($ok->textContent));
        $this->assertStringContainsString('text-danger-ink', $ok->getAttribute('class'));
        $busy = $this->render('<x-ispa::modal title="T" confirm-loading>x</x-ispa::modal>');
        $this->assertSame('true', $this->dom($busy)->query('//*[@data-part="ok"]')->item(0)->getAttribute('aria-busy'));

        // A footer slot replaces the buttons; a title slot replaces the title prop.
        $html = $this->render('<x-ispa::modal>x<x-slot:title>Own <em>title</em></x-slot:title><x-slot:footer><a href="/more">More</a></x-slot:footer></x-ispa::modal>');
        $dom = $this->dom($html);
        $this->assertSame(0, $dom->query('//*[@data-part="ok"]')->length);
        $this->assertSame('More', trim($dom->query('//*[@data-part="footer"]/a')->item(0)->textContent));
        $this->assertSame('Own title', trim($dom->query('//*[@data-part="title"]')->item(0)->textContent));

        // Centered and fullscreen change the layout classes; a wrap class goes to the dialog; the page's attributes too.
        $html = $this->render('<x-ispa::modal title="T" centered wrap-class-name="my-wrap" class="mt-3" data-test="yes">x</x-ispa::modal>');
        $dom = $this->dom($html);
        $dialog = $this->dialog($html);
        $this->assertStringContainsString('my-wrap', $dialog->getAttribute('class'));
        $this->assertStringContainsString('mt-3', $dialog->getAttribute('class'));
        $this->assertSame('yes', $dialog->getAttribute('data-test'));
        $this->assertStringContainsString('items-center', $dom->query('//*[@data-part="layout"]')->item(0)->getAttribute('class'));
        $full = $this->render('<x-ispa::modal title="T" fullscreen>x</x-ispa::modal>');
        $this->assertStringContainsString('h-full', $this->dom($full)->query('//*[@data-part="layout"]')->item(0)->getAttribute('class'));
        $this->assertStringNotContainsString('width:', $this->dom($full)->query('//*[@data-part="panel"]')->item(0)->getAttribute('style'));
    }

    public function test_modal_is_wired_to_the_dialog_component(): void
    {
        $html = $this->render('<x-ispa::modal id="rename" title="T" :keyboard="false" :mask-closable="false">x</x-ispa::modal>');
        $dialog = $this->dialog($html);
        $this->assertSame('rename', $dialog->getAttribute('id'));
        $data = $dialog->getAttribute('x-data');
        $this->assertStringStartsWith('ispaDialog(', $data);
        $this->assertStringContainsString('"keyboard":false', $data);
        $this->assertStringContainsString('"maskClosable":false', $data);
        $this->assertStringContainsString('"event":"cancel"', $data);
        $dom = $this->dom($html);
        $this->assertSame('cancel($event)', $dom->query('//*[@data-part="cancel"]')->item(0)->getAttribute('x-on:click'));
        $this->assertSame('ok($event)', $dom->query('//*[@data-part="ok"]')->item(0)->getAttribute('x-on:click'));
        $this->assertSame('cancel($event)', $dom->query('//*[@data-part="close"]')->item(0)->getAttribute('x-on:click'));
        // The page opens and closes it by id from any element.
        $this->assertNotSame('', $dialog->getAttribute('x-on:ispa-dialog-open.window'));
        $this->assertNotSame('', $dialog->getAttribute('x-on:ispa-dialog-close.window'));
    }

    public function test_modal_busy_state(): void
    {
        $part = fn (string $html, string $name): \DOMElement => $this->dom($html)->query('//*[@data-part="'.$name.'"]')->item(0);

        // Idle: everything can be pressed, and the script shows the spinner of OK while a promise given to `wait` is pending.
        $idle = $this->render('<x-ispa::modal title="T">x</x-ispa::modal>');
        foreach (['cancel', 'close'] as $name) {
            $this->assertFalse($part($idle, $name)->hasAttribute('disabled'));
            $this->assertSame('waiting', $part($idle, $name)->getAttribute('x-bind:disabled'));
        }
        $this->assertFalse($part($idle, 'ok')->hasAttribute('aria-busy'));
        $this->assertTrue($part($idle, 'spinner')->hasAttribute('hidden'));
        $this->assertSame('!waiting', $part($idle, 'spinner')->getAttribute('x-bind:hidden'));

        // Rendered as loading: one spinner, and Cancel and the close button are disabled, with and without the script.
        $busy = $this->render('<x-ispa::modal title="T" confirm-loading>x</x-ispa::modal>');
        foreach (['cancel', 'close'] as $name) {
            $this->assertTrue($part($busy, $name)->hasAttribute('disabled'));
            $this->assertSame('true', $part($busy, $name)->getAttribute('x-bind:disabled'));
        }
        $this->assertSame('true', $part($busy, 'ok')->getAttribute('aria-busy'));
        $this->assertSame(1, substr_count($busy, 'animate-spin'));
    }

    public function test_two_instances_have_distinct_ids(): void
    {
        $dom = $this->dom($this->render('<x-ispa::modal title="One">a</x-ispa::modal><x-ispa::modal title="Two">b</x-ispa::modal><x-ispa::drawer title="Three">c</x-ispa::drawer>'));
        $ids = [];
        foreach ($dom->query('//dialog') as $dialog) {
            $ids[] = $dialog->getAttribute('id');
            $ids[] = $dialog->getAttribute('aria-labelledby');
        }
        $this->assertCount(6, $ids);
        $this->assertCount(6, array_unique($ids));
        $this->assertNotContains('', $ids);
    }

    public function test_drawer_renders_closed_without_javascript(): void
    {
        $html = $this->render('<x-ispa::drawer title="Edit post">Body<x-slot:extra>Extra</x-slot:extra><x-slot:footer>Foot</x-slot:footer></x-ispa::drawer>');
        $dom = $this->dom($html);
        $dialog = $this->dialog($html);

        $this->assertFalse($dialog->hasAttribute('open'));
        $this->assertStringNotContainsString('x-cloak', $html);
        $this->assertSame('root', $dialog->getAttribute('data-part'));
        $title = $dom->query('//*[@data-part="title"]')->item(0);
        $this->assertSame('Edit post', trim($title->textContent));
        $this->assertSame($title->getAttribute('id'), $dialog->getAttribute('aria-labelledby'));
        $this->assertSame('Close', $dom->query('//*[@data-part="close"]')->item(0)->getAttribute('aria-label'));
        $this->assertSame('Extra', trim($dom->query('//*[@data-part="extra"]')->item(0)->textContent));
        $this->assertSame('Foot', trim($dom->query('//*[@data-part="footer"]')->item(0)->textContent));
        $this->assertSame('Body', trim($dom->query('//*[@data-part="body"]')->item(0)->textContent));
        $this->assertStringContainsString('ispaDialog(', $dialog->getAttribute('x-data'));
        $this->assertStringContainsString('"event":"close"', $dialog->getAttribute('x-data'));
        $this->assertSame('close($event)', $dom->query('//*[@data-part="close"]')->item(0)->getAttribute('x-on:click'));
    }

    public function test_drawer_placement_size_and_open(): void
    {
        $panel = fn (string $attrs) => $this->dom($this->render("<x-ispa::drawer title=\"T\" {$attrs}>x</x-ispa::drawer>"))->query('//*[@data-part="panel"]')->item(0);

        $right = $panel('');
        $this->assertContains('ml-auto', explode(' ', $right->getAttribute('class')));
        $this->assertStringContainsString('width: 378px', $right->getAttribute('style'));
        $left = $panel('placement="left" width="480"');
        $this->assertContains('mr-auto', explode(' ', $left->getAttribute('class')));
        $this->assertStringContainsString('width: 480px', $left->getAttribute('style'));
        $top = $panel('placement="top" height="200"');
        $this->assertContains('mb-auto', explode(' ', $top->getAttribute('class')));
        $this->assertStringContainsString('height: 200px', $top->getAttribute('style'));
        $this->assertContains('mt-auto', explode(' ', $panel('placement="bottom"')->getAttribute('class')));
        // An unknown placement is the right edge.
        $this->assertContains('ml-auto', explode(' ', $panel('placement="middle"')->getAttribute('class')));

        $open = $this->render('<x-ispa::drawer open title="T" :closable="false" root-class-name="my-root">x</x-ispa::drawer>');
        $dialog = $this->dialog($open);
        $this->assertTrue($dialog->hasAttribute('open'));
        $this->assertStringContainsString('my-root', $dialog->getAttribute('class'));
        $this->assertSame(0, $this->dom($open)->query('//*[@data-part="close"]')->length);
    }
}
