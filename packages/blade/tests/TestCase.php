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
    protected const COMPONENTS = ['box', 'button', 'badge', 'alert', 'empty', 'skeleton', 'count', 'stat-tile', 'segmented', 'switch', 'toast', 'pricing-toggle',
        // Static display components.
        'card', 'divider', 'tag', 'badge-count', 'avatar', 'icon', 'descriptions', 'descriptions-item', 'list', 'list-item', 'list-item-meta',
        'timeline', 'timeline-item', 'statistic', 'progress', 'result', 'spin', 'stat-strip', 'attention-strip', 'steps',
        // Form controls and form.
        'input', 'textarea', 'input-number', 'checkbox', 'checkbox-group', 'chip-group', 'radio', 'radio-group', 'radio-button', 'rate', 'slider',
        'select', 'select-option', 'select-opt-group', 'auto-complete', 'form', 'form-item',
        // Disclosure, navigation and overlays.
        'collapse', 'collapse-panel', 'tabs', 'tab-panel', 'pagination', 'dropdown', 'menu', 'menu-item', 'menu-divider', 'tooltip', 'popover', 'popconfirm', 'modal', 'drawer',
        // Table and tree.
        'table', 'tree',
        // Navigation, media and content.
        'breadcrumb', 'image', 'text-effect', 'copy-button', 'code-block', 'theme-switch', 'logo-marquee', 'carousel', 'carousel-item', 'testimonial', 'lightbox', 'toc', 'banner', 'action-bar', 'rating-summary', 'command-palette', 'plan-compare', 'otp-input', 'color-input', 'back-to-top', 'countdown', 'network-status', 'read-more', 'editable-text', 'share-button', 'float-button', 'ticker', 'embed', 'language-switch', 'app-download', 'toggle-button', 'sortable-list', 'calendar', 'avatar-group', 'save-status', 'announcement-pill', 'qr-code', 'reading-progress', 'sticky-header', 'password-strength', 'compare-slider', 'usage-meter', 'backdrop',
        // Pickers, cascader and upload.
        'date-picker', 'range-picker', 'time-picker', 'time-range-picker', 'cascader', 'upload',
    ];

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

    /** A script expression with the letters that JSON may write as an escape: Laravel 12 writes `\u0110` where Laravel 13 writes `Đ`. */
    protected function letters(string $script): string
    {
        return preg_replace_callback('/\\\\{1,2}u([0-9a-f]{4})/i', fn (array $m) => hexdec($m[1]) < 0x80 ? $m[0] : mb_chr(hexdec($m[1])), $script);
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
            'card' => "<x-ispa::card title=\"Delivery\" extra=\"Edit\" {$attributes}>Ships in two days.</x-ispa::card>",
            'divider' => "<x-ispa::divider {$attributes}>Or</x-ispa::divider>",
            'tag' => "<x-ispa::tag color=\"success\" closable {$attributes}>Published</x-ispa::tag>",
            'badge-count' => "<x-ispa::badge-count :count=\"120\" {$attributes}><span>Inbox</span></x-ispa::badge-count>",
            'avatar' => "<x-ispa::avatar alt=\"Minh Vuong\" {$attributes} />",
            'icon' => "<x-ispa::icon icon=\"check\" {$attributes} />",
            'descriptions' => "<x-ispa::descriptions bordered {$attributes}><x-ispa::descriptions-item label=\"Name\">Linh</x-ispa::descriptions-item><x-ispa::descriptions-item label=\"City\" :span=\"2\">Hue</x-ispa::descriptions-item></x-ispa::descriptions>",
            'descriptions-item' => "<x-ispa::descriptions :column=\"1\" {$attributes}><x-ispa::descriptions-item label=\"Name\">Linh</x-ispa::descriptions-item></x-ispa::descriptions>",
            'list' => "<x-ispa::list {$attributes}><x-ispa::list-item>One</x-ispa::list-item><x-ispa::list-item>Two</x-ispa::list-item></x-ispa::list>",
            'list-item' => "<x-ispa::list-item {$attributes}>One<x-slot:actions>Edit</x-slot:actions></x-ispa::list-item>",
            'list-item-meta' => "<x-ispa::list-item-meta title=\"Question\" description=\"Type: text\" {$attributes} />",
            'timeline' => "<x-ispa::timeline {$attributes}><x-ispa::timeline-item>Created</x-ispa::timeline-item><x-ispa::timeline-item color=\"green\">Paid</x-ispa::timeline-item></x-ispa::timeline>",
            'timeline-item' => "<x-ispa::timeline-item color=\"green\" {$attributes}>Paid</x-ispa::timeline-item>",
            'statistic' => "<x-ispa::statistic title=\"Revenue\" :value=\"1234.5\" suffix=\"VND\" {$attributes} />",
            'progress' => "<x-ispa::progress :percent=\"40\" aria-label=\"Upload\" {$attributes} />",
            'result' => "<x-ispa::result status=\"success\" title=\"Saved\" sub-title=\"Nothing else to do.\" {$attributes} />",
            'spin' => "<x-ispa::spin tip=\"Loading\" {$attributes}>Content</x-ispa::spin>",
            'stat-strip' => "<x-ispa::stat-strip :cols=\"2\" {$attributes}><x-ispa::stat-tile label=\"Views\" :value=\"10\" /><x-ispa::stat-tile label=\"Sales\" :value=\"4\" /></x-ispa::stat-strip>",
            'attention-strip' => "<x-ispa::attention-strip :items=\"[['key' => 'posts_pending', 'route' => '/posts', 'count' => 3], ['key' => 'payment_failed', 'route' => '/billing', 'count' => true, 'tone' => 'danger'], ['key' => 'none', 'route' => '/x', 'count' => 0]]\" {$attributes} />",
            'steps' => "<x-ispa::steps :current=\"1\" :items=\"[['title' => 'Draft'], ['title' => 'Review', 'description' => 'A second look'], ['title' => 'Publish']]\" {$attributes} />",
            'input' => "<x-ispa::input name=\"title\" value=\"Hello\" aria-label=\"Title\" {$attributes} />",
            'textarea' => "<x-ispa::textarea name=\"bio\" value=\"Hello\" aria-label=\"Bio\" {$attributes} />",
            'input-number' => "<x-ispa::input-number name=\"qty\" :model-value=\"3\" aria-label=\"Quantity\" {$attributes} />",
            'checkbox' => "<x-ispa::checkbox name=\"agree\" value=\"yes\" {$attributes}>Agree</x-ispa::checkbox>",
            'checkbox-group' => "<x-ispa::checkbox-group name=\"days\" :model-value=\"['mon']\" :options=\"['mon', 'tue']\" {$attributes} />",
            'radio' => "<x-ispa::radio-group name=\"plan\" model-value=\"pro\" {$attributes}><x-ispa::radio value=\"pro\">Pro</x-ispa::radio><x-ispa::radio value=\"team\">Team</x-ispa::radio></x-ispa::radio-group>",
            'radio-group' => "<x-ispa::radio-group name=\"plan\" model-value=\"pro\" :options=\"['pro', 'team']\" {$attributes} />",
            'radio-button' => "<x-ispa::radio-group name=\"view\" model-value=\"list\" {$attributes}><x-ispa::radio-button value=\"list\">List</x-ispa::radio-button><x-ispa::radio-button value=\"board\">Board</x-ispa::radio-button></x-ispa::radio-group>",
            'rate' => "<x-ispa::rate name=\"score\" :model-value=\"3\" {$attributes} />",
            'slider' => "<x-ispa::slider name=\"volume\" :model-value=\"40\" aria-label=\"Volume\" {$attributes} />",
            'select' => "<x-ispa::select name=\"status\" show-search aria-label=\"Status\" :options=\"[['label' => 'Draft', 'value' => 'draft'], ['label' => 'Review', 'value' => 'review']]\" {$attributes} />",
            'select-option' => "<x-ispa::select name=\"s\" show-search {$attributes}><x-ispa::select-option value=\"a\">A</x-ispa::select-option></x-ispa::select>",
            'select-opt-group' => "<x-ispa::select name=\"s\" show-search {$attributes}><x-ispa::select-opt-group label=\"G\"><x-ispa::select-option value=\"a\">A</x-ispa::select-option></x-ispa::select-opt-group></x-ispa::select>",
            'auto-complete' => "<x-ispa::auto-complete name=\"d\" :options=\"['ispa.io', 'ispa.tech']\" {$attributes} />",
            'form' => "<x-ispa::form action=\"/save\" method=\"post\" {$attributes}><x-ispa::form-item label=\"Email\" name=\"email\"><input name=\"email\"></x-ispa::form-item></x-ispa::form>",
            'form-item' => "<x-ispa::form-item label=\"Email\" name=\"email\" extra=\"We never share it.\" {$attributes}><input name=\"email\"></x-ispa::form-item>",
            'collapse' => "<x-ispa::collapse :model-value=\"['a']\" {$attributes}><x-ispa::collapse-panel key=\"a\" header=\"Shipping\">Ships in two days.</x-ispa::collapse-panel><x-ispa::collapse-panel key=\"b\" header=\"Billing\">Monthly.</x-ispa::collapse-panel></x-ispa::collapse>",
            'tabs' => "<x-ispa::tabs aria-label=\"Account\" {$attributes}><x-ispa::tab-panel key=\"a\" tab=\"Profile\">A</x-ispa::tab-panel><x-ispa::tab-panel key=\"b\" tab=\"Billing\">B</x-ispa::tab-panel></x-ispa::tabs>",
            'pagination' => "<x-ispa::pagination :total=\"95\" {$attributes} />",
            'dropdown' => "<x-ispa::dropdown {$attributes}><x-ispa::button>Actions</x-ispa::button><x-slot:overlay><x-ispa::menu><x-ispa::menu-item key=\"a\">A</x-ispa::menu-item></x-ispa::menu></x-slot:overlay></x-ispa::dropdown>",
            'menu' => "<x-ispa::menu {$attributes}><x-ispa::menu-item key=\"a\">A</x-ispa::menu-item><x-ispa::menu-divider /><x-ispa::menu-item key=\"b\" danger>B</x-ispa::menu-item></x-ispa::menu>",
            'tooltip' => "<x-ispa::tooltip title=\"Hint\" {$attributes}><x-ispa::button>Copy</x-ispa::button></x-ispa::tooltip>",
            'popover' => "<x-ispa::popover title=\"Columns\" {$attributes}><x-slot:content>Body</x-slot:content><x-ispa::button>Open</x-ispa::button></x-ispa::popover>",
            'popconfirm' => "<x-ispa::popconfirm title=\"Sure?\" {$attributes}><x-ispa::button>Delete</x-ispa::button></x-ispa::popconfirm>",
            'modal' => "<x-ispa::modal title=\"Rename\" {$attributes}>Body</x-ispa::modal>",
            'drawer' => "<x-ispa::drawer title=\"Edit\" {$attributes}>Body</x-ispa::drawer>",
            'collapse-panel' => "<x-ispa::collapse :model-value=\"['a']\" {$attributes}><x-ispa::collapse-panel key=\"a\" header=\"Shipping\">Ships in two days.</x-ispa::collapse-panel><x-ispa::collapse-panel key=\"b\" header=\"Billing\">Monthly.</x-ispa::collapse-panel></x-ispa::collapse>",
            'tab-panel' => "<x-ispa::tabs aria-label=\"Account\" {$attributes}><x-ispa::tab-panel key=\"a\" tab=\"Profile\">A</x-ispa::tab-panel><x-ispa::tab-panel key=\"b\" tab=\"Billing\">B</x-ispa::tab-panel></x-ispa::tabs>",
            'menu-item' => "<x-ispa::menu {$attributes}><x-ispa::menu-item key=\"a\">A</x-ispa::menu-item><x-ispa::menu-divider /><x-ispa::menu-item key=\"b\" danger>B</x-ispa::menu-item></x-ispa::menu>",
            'menu-divider' => "<x-ispa::menu {$attributes}><x-ispa::menu-item key=\"a\">A</x-ispa::menu-item><x-ispa::menu-divider /><x-ispa::menu-item key=\"b\" danger>B</x-ispa::menu-item></x-ispa::menu>",
            'table' => "<x-ispa::table :columns=\"[['title' => 'Name', 'dataIndex' => 'name', 'key' => 'name']]\" :data-source=\"[['key' => 1, 'name' => 'Ann']]\" {$attributes} />",
            'tree' => "<x-ispa::tree :tree-data=\"[['key' => 'docs', 'title' => 'Documents', 'children' => [['key' => 'a', 'title' => 'Contract.pdf']]], ['key' => 'pics', 'title' => 'Pictures']]\" aria-label=\"Files\" {$attributes} />",
            'date-picker' => "<x-ispa::date-picker name=\"when\" model-value=\"2026-12-14\" aria-label=\"Date\" {$attributes} />",
            'range-picker' => "<x-ispa::range-picker name=\"stay\" :model-value=\"['2026-12-01', '2026-12-09']\" {$attributes} />",
            'time-picker' => "<x-ispa::time-picker name=\"at\" model-value=\"09:05:00\" aria-label=\"Time\" {$attributes} />",
            'time-range-picker' => "<x-ispa::time-range-picker name=\"open\" :model-value=\"['08:00:00', '17:30:00']\" {$attributes} />",
            'cascader' => "<x-ispa::cascader name=\"area\" :options=\"[['value' => 1, 'label' => 'A', 'children' => [['value' => 11, 'label' => 'B']]]]\" {$attributes} />",
            'upload' => "<x-ispa::upload name=\"docs\" {$attributes} />",
            'pricing-toggle' => "<x-ispa::pricing-toggle :plan=\"1\" yearly-note=\"2 months free\" :plans=\"[['name' => 'Basic', 'hint' => 'One workspace', 'monthly' => 199000, 'yearly' => 166000, 'features' => ['3 projects']], ['name' => 'Pro', 'monthly' => 399000, 'yearly' => 333000, 'features' => ['Unlimited projects', 'Priority support'], 'recommended' => true]]\" {$attributes}><x-slot:action><button type=\"button\">Start</button></x-slot:action></x-ispa::pricing-toggle>",
            'breadcrumb' => "<x-ispa::breadcrumb :items=\"[['label' => 'Home', 'href' => '/'], ['label' => 'Courses', 'href' => '/courses'], ['label' => 'Intro']]\" {$attributes} />",
            'image' => "<x-ispa::image src=\"/a.jpg\" alt=\"A lake\" :width=\"640\" :height=\"360\" {$attributes} />",
            'text-effect' => "<x-ispa::text-effect text=\"Build sites that feel alive\" {$attributes} />",
            'copy-button' => "<x-ispa::copy-button value=\"sk_live_123\" {$attributes} />",
            'code-block' => "<x-ispa::code-block :items=\"[['label' => 'npm', 'code' => 'npm install x'], ['label' => 'pnpm', 'code' => 'pnpm add x']]\" language=\"bash\" {$attributes} />",
            'carousel' => "<x-ispa::carousel {$attributes}><x-ispa::carousel-item>One</x-ispa::carousel-item><x-ispa::carousel-item>Two</x-ispa::carousel-item></x-ispa::carousel>",
            'carousel-item' => "<x-ispa::carousel-item {$attributes}>One</x-ispa::carousel-item>",
            'testimonial' => "<x-ispa::testimonial quote=\"Great tool.\" author=\"Linh Tran\" role=\"Acme\" :rating=\"4.5\" {$attributes} />",
            'lightbox' => "<x-ispa::lightbox :items=\"[['src' => '/a.jpg', 'alt' => 'Sunrise', 'caption' => 'Sunrise'], ['src' => '/b.jpg', 'alt' => 'Street']]\" {$attributes} />",
            'compare-slider' => "<x-ispa::compare-slider :before=\"['src' => '/b.jpg', 'alt' => 'Before']\" :after=\"['src' => '/a.jpg', 'alt' => 'After']\" ratio=\"16/9\" {$attributes} />",
            'usage-meter' => "<x-ispa::usage-meter :segments=\"[['label' => 'Photos', 'value' => 20], ['label' => 'Documents', 'value' => 10, 'color' => 'info']]\" :max=\"100\" label=\"Storage\" unit=\"GB\" {$attributes} />",
            'backdrop' => "<x-ispa::backdrop {$attributes} />",
            'password-strength' => "<x-ispa::password-strength {$attributes} />",
            'back-to-top' => "<x-ispa::back-to-top {$attributes} />",
            'countdown' => "<x-ispa::countdown to=\"2099-01-01T00:00:00+07:00\" {$attributes} />",
            'network-status' => "<x-ispa::network-status {$attributes} />",
            'read-more' => "<x-ispa::read-more {$attributes}>A long text.</x-ispa::read-more>",
            'editable-text' => "<x-ispa::editable-text label=\"Project name\" model-value=\"Spring campaign\" {$attributes} />",
            'share-button' => "<x-ispa::share-button url=\"https://example.com/post\" title=\"A post\" {$attributes} />",
            'float-button' => "<x-ispa::float-button :items=\"[['label' => 'Call us', 'href' => 'tel:+84900000000', 'icon' => 'check'], ['label' => 'Chat', 'icon' => 'arrow-up']]\" {$attributes} />",
            'theme-switch' => "<x-ispa::theme-switch {$attributes} />",
            'announcement-pill' => "<x-ispa::announcement-pill href=\"/releases\" badge=\"New\" {$attributes}>Element 2026.12 is out</x-ispa::announcement-pill>",
            'save-status' => "<x-ispa::save-status id=\"draft\" state=\"saved\" {$attributes} />",
            'qr-code' => "<x-ispa::qr-code value=\"https://example.com\" {$attributes} />",
            'reading-progress' => "<x-ispa::reading-progress {$attributes} />",
            'sticky-header' => "<x-ispa::sticky-header {$attributes}>Site</x-ispa::sticky-header>",
            'toc' => "<x-ispa::toc :items=\"[['id' => 'intro', 'label' => 'Intro'], ['id' => 'setup', 'label' => 'Setup', 'level' => 3]]\" {$attributes} />",
            'otp-input' => "<x-ispa::otp-input {$attributes} />",
            'color-input' => "<x-ispa::color-input value=\"#81300e\" :presets=\"['#81300e', '#1d4ed8']\" contrast-with=\"#ffffff\" name=\"brand\" {$attributes} />",
            'plan-compare' => "<x-ispa::plan-compare :plans=\"[['id' => 'free', 'name' => 'Free', 'price' => 0], ['id' => 'pro', 'name' => 'Pro', 'price' => 29, 'highlight' => true]]\" :features=\"[['id' => 'a', 'label' => 'Projects']]\" :values=\"['a' => ['free' => '3', 'pro' => true]]\" {$attributes} />",
            'command-palette' => "<x-ispa::command-palette :items=\"[['id' => 'home', 'label' => 'Home', 'group' => 'Pages'], ['id' => 'out', 'label' => 'Sign out']]\" {$attributes} />",
            'rating-summary' => "<x-ispa::rating-summary :average=\"4.6\" :count=\"100\" :distribution=\"[5 => 70, 4 => 20, 3 => 6, 2 => 3, 1 => 1]\" {$attributes} />",
            'action-bar' => "<x-ispa::action-bar {$attributes}>Saved</x-ispa::action-bar>",
            'banner' => "<x-ispa::banner label=\"News\" {$attributes}>We launched.</x-ispa::banner>",
            'logo-marquee' => "<x-ispa::logo-marquee {$attributes}><img src=\"/a.svg\" alt=\"Acme\" /></x-ispa::logo-marquee>",
            'ticker' => "<x-ispa::ticker :items=\"[['label' => 'Admissions open', 'href' => '/admissions', 'meta' => '12/12'], ['label' => 'Holiday schedule']]\" {$attributes} />",
            'embed' => "<x-ispa::embed src=\"https://www.youtube.com/watch?v=dQw4w9WgXcQ\" title=\"Welcome film\" {$attributes} />",
            'language-switch' => "<x-ispa::language-switch :items=\"[['code' => 'vi', 'label' => 'Tiếng Việt', 'href' => '/vi', 'current' => true], ['code' => 'en', 'label' => 'English', 'href' => '/en']]\" {$attributes} />",
            'toggle-button' => "<x-ispa::toggle-button label=\"Like\" :count=\"12\" {$attributes} />",
            'add-to-calendar' => "<x-ispa::add-to-calendar title=\"Christmas Mass\" start=\"2026-12-24T23:30:00+07:00\" location=\"Notre-Dame, Ho Chi Minh City\" {$attributes} />",
            'sortable-list' => "<x-ispa::sortable-list name=\"order\" {$attributes}><x-ispa::sortable-list.item value=\"a\" label=\"Mass times\">Mass times</x-ispa::sortable-list.item><x-ispa::sortable-list.item value=\"b\" label=\"Contact\">Contact</x-ispa::sortable-list.item></x-ispa::sortable-list>",
            'calendar' => "<x-ispa::calendar month=\"2026-12\" today=\"2026-12-18\" :events=\"[['title' => 'Christmas Mass', 'start' => '2026-12-24T23:30']]\" {$attributes} />",
            'avatar-group' => "<x-ispa::avatar-group :items=\"[['name' => 'Linh Tran'], ['name' => 'Minh Vuong']]\" {$attributes} />",
            'app-download' => "<x-ispa::app-download ios=\"https://apps.apple.com/app/id1\" android=\"https://play.google.com/store/apps/details?id=vn.app\" {$attributes} />",
            'chip-group' =>"<x-ispa::chip-group label=\"Type\" name=\"type\" :options=\"[['value' => 'a', 'label' => 'Churches', 'count' => 12], ['value' => 'b', 'label' => 'Shrines']]\" {$attributes} />",
        };
    }
}
