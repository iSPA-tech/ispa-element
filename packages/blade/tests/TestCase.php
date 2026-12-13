<?php

namespace IspaTech\Element\Blade\Tests;

use DOMDocument;
use DOMElement;
use DOMXPath;
use Illuminate\Support\Facades\Blade;
use IspaTech\Element\Blade\ElementServiceProvider;
use Orchestra\Testbench\TestCase as Orchestra;

abstract class TestCase extends Orchestra
{
    /** Every component of the package, by contract id. */
    protected const COMPONENTS = ['box', 'button', 'badge', 'alert', 'empty', 'skeleton', 'count', 'stat-tile', 'segmented', 'switch', 'toast', 'pricing-toggle'];

    protected function getPackageProviders($app): array
    {
        return [ElementServiceProvider::class];
    }

    /** Render a Blade string with the package components available. */
    protected function render(string $blade, array $data = []): string
    {
        return trim(Blade::render($blade, $data));
    }

    protected function dom(string $html): DOMXPath
    {
        $document = new DOMDocument();
        // The meta tag makes libxml read the markup as UTF-8; errors are silenced because it does not know HTML5 tags.
        @$document->loadHTML('<!doctype html><html><head><meta charset="utf-8"></head><body>'.$html.'</body></html>');

        return new DOMXPath($document);
    }

    /** The first element of the rendered markup: the component root. */
    protected function root(string $html): DOMElement
    {
        $root = $this->dom($html)->query('//body/*')->item(0);
        $this->assertInstanceOf(DOMElement::class, $root, 'the component rendered no element');

        return $root;
    }

    /** A tag that renders the component in an ordinary state, with `$attributes` added to it. */
    protected function sample(string $id, string $attributes = ''): string
    {
        return match ($id) {
            'box' => "<x-ispa::box {$attributes}>Content</x-ispa::box>",
            'button' => "<x-ispa::button {$attributes}>Save</x-ispa::button>",
            'badge' => "<x-ispa::badge variant=\"success\" dismissible {$attributes}>Paid</x-ispa::badge>",
            'alert' => "<x-ispa::alert variant=\"warning\" title=\"Check the form\" dismissible {$attributes}>Two fields are empty.</x-ispa::alert>",
            'empty' => "<x-ispa::empty description=\"Add the first one.\" {$attributes} />",
            'skeleton' => "<x-ispa::skeleton avatar {$attributes} />",
            'count' => "<x-ispa::count :value=\"1234.5\" {$attributes} />",
            'stat-tile' => "<x-ispa::stat-tile label=\"Page views\" :value=\"12480\" :previous=\"10400\" {$attributes} />",
            'segmented' => "<x-ispa::segmented model-value=\"week\" aria-label=\"Period\" :options=\"[['label' => 'Day', 'value' => 'day'], ['label' => 'Week', 'value' => 'week'], ['label' => 'Month', 'value' => 'month', 'disabled' => true]]\" {$attributes} />",
            'switch' => "<x-ispa::switch :model-value=\"true\" text-on=\"On\" text-off=\"Off\" title=\"Email alerts\" {$attributes} />",
            'toast' => "<x-ispa::toast {$attributes} />",
            'pricing-toggle' => "<x-ispa::pricing-toggle :plan=\"1\" yearly-note=\"2 months free\" :plans=\"[['name' => 'Basic', 'hint' => 'One workspace', 'monthly' => 199000, 'yearly' => 166000, 'features' => ['3 projects']], ['name' => 'Pro', 'monthly' => 399000, 'yearly' => 333000, 'features' => ['Unlimited projects', 'Priority support'], 'recommended' => true]]\" {$attributes}><x-slot:action><button type=\"button\">Start</button></x-slot:action></x-ispa::pricing-toggle>",
        };
    }
}
