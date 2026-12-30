<?php

namespace IspaTech\Element\Blade\Tests;

use DOMElement;
use DOMXPath;
use Illuminate\Support\MessageBag;
use Illuminate\Support\ViewErrorBag;

/** Cascader and upload: what a plain HTML form posts without JavaScript, old input, the error bag, ids, the closed state. */
class CascaderUploadTest extends TestCase
{
    private const PLACES = "[['id' => 1, 'name' => 'Hà Nội', 'children' => [['id' => 11, 'name' => 'Ba Đình'], ['id' => 12, 'name' => 'Cầu Giấy', 'disabled' => true], ['id' => 13, 'name' => 'Đống Đa']]], ['id' => 2, 'name' => 'Đà Nẵng', 'children' => [['id' => 21, 'name' => 'Hải Châu'], ['id' => 22, 'name' => 'Sơn Trà']]], ['id' => 3, 'name' => 'Huế']]";

    private const NAMES = ":field-names=\"['label' => 'name', 'value' => 'id']\"";

    private function cascader(string $attributes = ''): string
    {
        return $this->render('<x-ispa::cascader name="area" :options="'.self::PLACES.'" '.self::NAMES." aria-label=\"Area\" {$attributes} />");
    }

    /** The last request's input, as a redirect back leaves it: flashed to the session the request reads. */
    private function flashOld(array $input): void
    {
        $store = $this->app['session.store'];
        $store->flashInput($input);
        request()->setLaravelSession($store);
    }

    private function errors(string $name, string $message = 'Pick one.'): void
    {
        view()->share('errors', (new ViewErrorBag)->put('default', new MessageBag([$name => [$message]])));
    }

    /** @return list<string> the values of the selected options of the first native select */
    private function selected(DOMXPath $dom): array
    {
        $out = [];
        foreach ($dom->query('//select//option[@selected]') as $option) {
            $out[] = $option->getAttribute('value');
        }

        return $out;
    }

    // ------------------------------------------------------------------ cascader

    public function test_cascader_posts_the_path(): void
    {
        // Without JavaScript: a native select of the leaf paths joined with " / "; the option value is the path of
        // values, each encoded with rawurlencode and joined with "/", and the select posts it as one `area` value.
        $html = $this->cascader(':value="[2, 22]"');
        $dom = $this->dom($html);
        $select = $dom->query('//select[@name="area"]')->item(0);
        $this->assertInstanceOf(DOMElement::class, $select);
        $this->assertSame('', $select->getAttribute('multiple'));
        $labels = array_map(fn (DOMElement $o) => trim($o->textContent), iterator_to_array($dom->query('//select//option[@value!=""]')));
        $this->assertSame(['Hà Nội / Ba Đình', 'Hà Nội / Cầu Giấy', 'Hà Nội / Đống Đa', 'Đà Nẵng / Hải Châu', 'Đà Nẵng / Sơn Trà', 'Huế'], $labels);
        $this->assertSame(['2/22'], $this->selected($dom));
        $this->assertSame(1, $dom->query('//option[@value="1/12" and @disabled]')->length);
        // No hidden inputs before Alpine runs: the select is the only thing that posts.
        $this->assertSame(0, $dom->query('//input[@type="hidden"]')->length);
        // With Alpine: the config names the posted fields (`area[]`, one entry per level) and carries the typed values.
        $config = $root = $this->root($html)->getAttribute('x-data');
        $this->assertStringStartsWith('ispaCascader(', $config);
        $this->assertStringContainsString('"name":"area"', $config);
        $this->assertStringContainsString('"value":[2,22]', $config);
        $this->assertSame('', $this->root($html)->getAttribute('hidden'));

        // A branch is an option too with change-on-select.
        $dom = $this->dom($this->cascader('change-on-select :value="[1]"'));
        $this->assertSame(['1'], $this->selected($dom));
        $this->assertSame(1, $dom->query('//select//option[@value="2"]')->length);

        // Several paths: a multiple select posting `area[]`, one path key each. A chosen branch selects every leaf under it.
        $dom = $this->dom($this->cascader('multiple :value="[[2], [1, 13]]"'));
        $this->assertSame(1, $dom->query('//select[@name="area[]"][@multiple]')->length);
        $this->assertSame(['1/13', '2/21', '2/22'], $this->selected($dom));

        // The prompt: an empty option, chosen while nothing is.
        $dom = $this->dom($this->cascader('placeholder="Chọn khu vực"'));
        $this->assertSame([''], $this->selected($dom));
        $this->assertSame('Chọn khu vực', trim($dom->query('//select//option[@value=""]')->item(0)->textContent));
    }

    public function test_cascader_refills_from_old_input_and_the_error_bag(): void
    {
        // What the JS-enhanced form posted: `area[]` with one entry per level.
        $this->flashOld(['area' => ['2', '21']]);
        $this->assertSame(['2/21'], $this->selected($this->dom($this->cascader(':value="[3]"'))));
        // What the select posted without JS: one path key.
        $this->flashOld(['area' => '1/13']);
        $this->assertSame(['1/13'], $this->selected($this->dom($this->cascader(':value="[3]"'))));
        // Several paths, from `area[0][]`, `area[1][]` and from `area[]` path keys.
        $this->flashOld(['area' => [['1', '11'], ['3']]]);
        $this->assertSame(['1/11', '3'], $this->selected($this->dom($this->cascader('multiple'))));
        $this->flashOld(['area' => ['2/22']]);
        $this->assertSame(['2/22'], $this->selected($this->dom($this->cascader('multiple'))));
        // A path the tree no longer has is dropped.
        $this->flashOld(['area' => ['9', '9']]);
        $this->assertSame([''], $this->selected($this->dom($this->cascader())));

        $this->flashOld([]);
        $this->errors('area');
        $dom = $this->dom($this->cascader());
        $this->assertSame('true', $dom->query('//select')->item(0)->getAttribute('aria-invalid'));
        $this->assertSame('ispa-error-area', $dom->query('//select')->item(0)->getAttribute('aria-describedby'));
        $this->assertStringContainsString('inset-ring-danger', $dom->query('//*[@data-part="native"]')->item(0)->getAttribute('class'));
    }

    public function test_cascader_two_instances_have_distinct_ids(): void
    {
        $html = $this->render('<x-ispa::cascader name="a" :options="'.self::PLACES.'" /><x-ispa::cascader name="b" :options="'.self::PLACES.'" />');
        $dom = $this->dom($html);
        $ids = array_map(fn (DOMElement $el) => $el->getAttribute('id'), iterator_to_array($dom->query('//*[@role="tree"]')));
        $this->assertCount(2, $ids);
        $this->assertNotSame($ids[0], $ids[1]);
        $controls = array_map(fn (DOMElement $el) => $el->getAttribute('aria-controls'), iterator_to_array($dom->query('//input[@role="combobox"]')));
        $this->assertSame($ids, $controls);
    }

    public function test_cascader_closed_panel_renders_without_javascript(): void
    {
        $html = $this->cascader(':value="[3]" show-search placeholder="Tìm" not-found-content="Không có"');
        $dom = $this->dom($html);
        $this->assertStringNotContainsString('x-cloak', $html);
        // The native select is shown, the enhanced field and the panel wait for Alpine, closed.
        $this->assertSame(0, $dom->query('//*[@data-part="native"][@hidden]')->length);
        $this->assertSame(1, $dom->query('//*[@data-part="field"][@hidden]')->length);
        $panel = $dom->query('//*[@role="tree"]')->item(0);
        $this->assertTrue($panel->hasAttribute('hidden'));
        $combo = $dom->query('//input[@role="combobox"]')->item(0);
        $this->assertSame('false', $combo->getAttribute('aria-expanded'));
        $this->assertSame('list', $combo->getAttribute('aria-autocomplete'));
        $this->assertSame('Không có', trim($dom->query('//*[@data-part="empty"]')->item(0)->textContent));
        // The strings of the enhanced field are in the markup.
        $this->assertSame(1, $dom->query('//*[@data-part="clear"][@aria-label="Clear"]')->length);
        $this->assertSame(1, $this->dom($this->cascader('multiple'))->query('//template[@data-part="tag-template"]')->length);
        $this->assertSame(1, $dom->query('//template[@data-part="row-template"]')->length);

        // Disabled: the select is disabled and the combobox too.
        $dom = $this->dom($this->cascader('disabled :value="[3]"'));
        $this->assertSame(1, $dom->query('//select[@disabled]')->length);
        $this->assertSame(1, $dom->query('//input[@role="combobox"][@disabled]')->length);
    }

    // ------------------------------------------------------------------ upload

    public function test_upload_is_a_multipart_file_input(): void
    {
        $html = $this->render('<x-ispa::upload name="photos" multiple accept=".png,.pdf" aria-label="Photos" />');
        $dom = $this->dom($html);
        $input = $dom->query('//input[@type="file"]')->item(0);
        $this->assertInstanceOf(DOMElement::class, $input);
        $this->assertSame('photos[]', $input->getAttribute('name'));
        $this->assertTrue($input->hasAttribute('multiple'));
        $this->assertSame('.png,.pdf', $input->getAttribute('accept'));
        $this->assertSame('Photos', $input->getAttribute('aria-label'));
        $this->assertFalse($input->hasAttribute('hidden'));

        // One file: the plain name; `form` carries the encoding when it is given.
        $html = $this->render('<x-ispa::form action="/profile" method="post" enctype="multipart/form-data"><x-ispa::upload name="avatar" /></x-ispa::form>');
        $dom = $this->dom($html);
        $this->assertSame('multipart/form-data', $dom->query('//form')->item(0)->getAttribute('enctype'));
        $this->assertSame(1, $dom->query('//form//input[@type="file"][@name="avatar"][not(@multiple)]')->length);

        // The page's own name keeps its brackets; disabled disables the input.
        $dom = $this->dom($this->render('<x-ispa::upload name="docs[]" multiple disabled />'));
        $this->assertSame(1, $dom->query('//input[@type="file"][@name="docs[]"][@disabled]')->length);
    }

    public function test_upload_state_is_in_the_markup(): void
    {
        $html = $this->render('<x-ispa::upload name="docs" action="/api/upload" :max-count="3" list-type="picture" :data="[\'folder\' => \'images\']" with-credentials><x-ispa::button>Select</x-ispa::button></x-ispa::upload>');
        $dom = $this->dom($html);
        $root = $this->root($html);
        $config = $root->getAttribute('x-data');
        $this->assertStringStartsWith('ispaUpload(', $config);
        $this->assertStringContainsString('"action":"\/api\/upload"', $config);
        $this->assertStringContainsString('"name":"docs"', $config);
        $this->assertStringContainsString('"maxCount":3', $config);
        $this->assertStringContainsString('"folder":"images"', $config);
        $this->assertStringContainsString('"listType":"picture"', $config);
        $this->assertStringContainsString('"withCredentials":true', $config);
        // A button slot waits for Alpine; the native input is the way in until then.
        $this->assertSame(1, $dom->query('//*[@data-part="trigger"][@hidden]//button')->length);
        $this->assertSame(1, $dom->query('//input[@type="file"][not(@hidden)]')->length);
        // Live and alert regions exist from the start, empty.
        $live = $dom->query('//*[@role="status"][@aria-live="polite"]')->item(0);
        $this->assertInstanceOf(DOMElement::class, $live);
        $this->assertSame('', trim($live->textContent));
        // One for an upload that fails, one for a form that is sent too soon.
        $this->assertSame(['alert', 'error'], array_map(fn (DOMElement $el) => $el->getAttribute('data-part'), iterator_to_array($dom->query('//*[@role="alert"]'))));
        $this->assertSame(1, $dom->query('//template[@data-part="file-template"]')->length);
        $this->assertStringNotContainsString('x-cloak', $html);
        // Without a list no row has a remove button, so the line of the refusal has one to cancel.
        $this->assertSame(0, $dom->query('//*[@data-part="cancel"]')->length);
        $cancel = $this->dom($this->render('<x-ispa::upload name="docs" action="/up" :show-upload-list="false">Files</x-ispa::upload>'))->query('//button[@type="button"][@hidden][@data-part="cancel"]');
        $this->assertSame('Cancel the upload', trim($cancel->item(0)->textContent));

        // The drop zone is one button.
        $dom = $this->dom($this->render('<x-ispa::upload name="docs" dragger>Drop files here</x-ispa::upload>'));
        $zone = $dom->query('//*[@data-part="zone"]')->item(0);
        $this->assertSame('button', $zone->getAttribute('role'));
        $this->assertSame('0', $zone->getAttribute('tabindex'));
        $this->assertTrue($zone->hasAttribute('hidden'));
        $this->assertSame('Drop files here', trim($zone->textContent));

        // Two instances: distinct ids.
        $dom = $this->dom($this->render('<x-ispa::upload name="a" /><x-ispa::upload name="b" />'));
        $ids = array_map(fn (DOMElement $el) => $el->getAttribute('id'), iterator_to_array($dom->query('//*[@role="status"]')));
        $this->assertCount(2, $ids);
        $this->assertNotSame('', $ids[0]);
        $this->assertNotSame($ids[0], $ids[1]);
    }

    public function test_upload_lists_existing_files_and_refills_from_old_input(): void
    {
        $files = "[['name' => 'brochure.pdf', 'url' => '/files/brochure.pdf', 'value' => 'brochure.pdf'], ['name' => 'huge.png', 'status' => 'error', 'message' => 'File is too large']]";
        $html = $this->render("<x-ispa::upload name=\"docs\" :file-list=\"{$files}\" />");
        $dom = $this->dom($html);
        $items = $dom->query('//*[@data-part="list"]//*[@data-part="file"]');
        $this->assertSame(2, $items->length);
        $this->assertSame('done', $items->item(0)->getAttribute('data-status'));
        $this->assertSame('error', $items->item(1)->getAttribute('data-status'));
        $this->assertSame('/files/brochure.pdf', $dom->query('//ul//a[@data-part="name"]')->item(0)->getAttribute('href'));
        $this->assertSame('File is too large', trim($dom->query('//ul[@data-part="list"]//*[@data-part="status"]')->item(0)->textContent));
        // The finished file posts its value; the failed one does not. Remove waits for Alpine.
        $this->assertSame(['brochure.pdf'], array_map(fn (DOMElement $el) => $el->getAttribute('value'), iterator_to_array($dom->query('//input[@type="hidden"][@name="docs[]"]'))));
        $this->assertSame(2, $dom->query('//ul//button[@data-part="remove"][@hidden][@aria-label]')->length);
        $this->assertSame('Remove brochure.pdf', $dom->query('//ul//button[@data-part="remove"]')->item(0)->getAttribute('aria-label'));

        // old(): what the answers of the server became on the last post.
        $this->flashOld(['docs' => ['uploads/a.pdf', 'uploads/b.pdf']]);
        $dom = $this->dom($this->render('<x-ispa::upload name="docs" />'));
        $this->assertSame(['uploads/a.pdf', 'uploads/b.pdf'], array_map(fn (DOMElement $el) => $el->getAttribute('value'), iterator_to_array($dom->query('//input[@type="hidden"][@name="docs[]"]'))));
        $this->assertSame(['a.pdf', 'b.pdf'], array_map(fn (DOMElement $el) => trim($el->textContent), iterator_to_array($dom->query('//ul//*[@data-part="name"]'))));
    }

    public function test_upload_drops_an_unsafe_address_and_follows_the_error_bag_and_the_form(): void
    {
        $dom = $this->dom($this->render('<x-ispa::upload name="docs" :file-list="[[\'name\' => \'x.pdf\', \'url\' => \'javascript:alert(1)\', \'value\' => \'x\']]" />'));
        $this->assertSame(0, $dom->query('//ul//a')->length);
        $this->assertStringNotContainsString('javascript:', $dom->query('//body/*')->item(0)->getAttribute('x-data'));

        view()->share('errors', (new \Illuminate\Support\ViewErrorBag)->put('default', new \Illuminate\Support\MessageBag(['docs' => ['Add a file.']])));
        $dom = $this->dom($this->render('<x-ispa::form disabled><x-ispa::upload name="docs" dragger aria-describedby="hint">Drop</x-ispa::upload></x-ispa::form>'));
        $this->assertSame('hint '.\IspaTech\Element\Blade\Support::errorId('docs'), $dom->query('//input[@type="file"]')->item(0)->getAttribute('aria-describedby'));
        $this->assertSame('true', $dom->query('//*[@data-part="zone"]')->item(0)->getAttribute('aria-disabled'));
    }

    public function test_cascader_path_reads_both_shapes_into_the_same_array(): void
    {
        $path = fn (mixed $value, bool $multiple = false) => \IspaTech\Element\Blade\Support::cascaderPath($value, $multiple);

        // One path: a string from the no-JS select, or the parts Alpine posts as `name[]`.
        $this->assertSame(['2', '22'], $path('2/22'));
        $this->assertSame(['2', '22'], $path(['2', '22']));
        $this->assertSame(['2'], $path('2'));
        $this->assertSame(['2'], $path(['2']));
        $this->assertSame([], $path(null));
        $this->assertSame([], $path(''));
        $this->assertSame([], $path([]));
        // A value that holds "/" is encoded in the string shape, so the separator cannot collide with it.
        $this->assertSame(['a/b', 'c'], $path('a%2Fb/c'));
        $this->assertSame(['a/b', 'c'], $path(['a/b', 'c']));
        // Numbers from a controller test or JSON come back as strings, the same as a form post.
        $this->assertSame(['2', '22'], $path([2, 22]));

        // Several paths: `name[]` of strings from the no-JS select, or `name[i][]` from Alpine.
        $this->assertSame([['2', '22'], ['3']], $path(['2/22', '3'], true));
        $this->assertSame([['2', '22'], ['3']], $path([['2', '22'], ['3']], true));
        $this->assertSame([['2']], $path(['2'], true));
        $this->assertSame([], $path(null, true));
        $this->assertSame([], $path([''], true));
    }

    public function test_the_no_javascript_option_values_decode_to_the_path(): void
    {
        $html = $this->render('<x-ispa::cascader name="area" :options="[[\'value\' => \'a/b\', \'label\' => \'A\', \'children\' => [[\'value\' => \'c d\', \'label\' => \'C\']]]]" />');
        $option = $this->dom($html)->query('//select/option[@value!=""]')->item(0);
        $this->assertNotNull($option);
        $this->assertSame(['a/b', 'c d'], \IspaTech\Element\Blade\Support::cascaderPath($option->getAttribute('value')));
    }
}

