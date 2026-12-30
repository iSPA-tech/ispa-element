<?php

namespace IspaTech\Element\Blade\Tests;

class StringsTest extends TestCase
{
    public function test_every_string_has_vi_wording(): void
    {
        $en = $this->flatten(require __DIR__.'/../resources/lang/en/element.php');
        $vi = $this->flatten(require __DIR__.'/../resources/lang/vi/element.php');

        $this->assertNotEmpty($en);
        $this->assertSame([], array_values(array_diff(array_keys($en), array_keys($vi))), 'a key is missing from vi/element.php');
        $this->assertSame([], array_values(array_diff(array_keys($vi), array_keys($en))), 'a key of vi/element.php is not in en/element.php');
        foreach ($vi as $key => $text) {
            $this->assertNotSame('', trim($text), "{$key}: empty vi wording");
        }
    }

    public function test_every_string_a_view_uses_exists(): void
    {
        $en = $this->flatten(require __DIR__.'/../resources/lang/en/element.php');
        foreach (glob(__DIR__.'/../resources/views/components/*.blade.php') as $view) {
            preg_match_all("/ispa-element::element\.([a-z0-9_.]+)/", (string) file_get_contents($view), $matches);
            foreach ($matches[1] as $key) {
                $this->assertArrayHasKey($key, $en, basename($view).": string {$key} has no wording");
            }
        }
    }

    /** @return array<string, string> */
    private function flatten(array $lines, string $prefix = ''): array
    {
        $flat = [];
        foreach ($lines as $key => $value) {
            is_array($value) ? $flat += $this->flatten($value, $prefix.$key.'.') : $flat[$prefix.$key] = $value;
        }

        return $flat;
    }

    public function test_strings_tag_gives_the_javascript_strings_in_the_page_language(): void
    {
        $json = fn () => json_decode((string) preg_replace('/^.*?<script[^>]*data-ispa-strings[^>]*>(.*?)<\/script>.*$/s', '$1', $this->render('<x-ispa::strings />')), true);

        $this->assertStringContainsString('type="application/json"', $this->render('<x-ispa::strings />'));
        $this->assertSame('OK', $json()['confirm.ok']);
        $this->assertSame('Type {text} to confirm', $json()['confirm.type-to-confirm']);
        $this->assertSame('Dismiss', $json()['notification.dismiss']);

        $this->app->setLocale('vi');
        $this->assertSame(['confirm.ok' => 'Đồng ý', 'confirm.cancel' => 'Hủy', 'confirm.type-to-confirm' => 'Gõ {text} để xác nhận', 'notification.dismiss' => 'Đóng thông báo', 'tree.error' => 'Không tải được danh sách. Vui lòng thử lại.', 'cascader.empty' => 'Không có dữ liệu', 'cascader.clear' => 'Bỏ chọn', 'cascader.remove' => 'Gỡ', 'upload.remove' => 'Gỡ :name', 'upload.uploading' => ':name: đang tải lên', 'upload.progress' => ':name: :percent%', 'upload.done' => ':name: đã tải lên', 'upload.error' => ':name: tải lên không được', 'upload.error_detail' => ':name: tải lên không được, :message', 'upload.failed' => 'Tải lên không được', 'upload.wait' => 'Đang tải lên: :name. Vui lòng đợi tải xong hoặc gỡ tệp.'], $json());
        // Readable as written, not as \uXXXX escapes, and safe inside a script element.
        $this->assertStringContainsString('Đồng ý', $this->render('<x-ispa::strings />'));
        $this->assertStringNotContainsString('</script><', $this->render('<x-ispa::strings />'));
    }

    public function test_every_string_the_plugin_builds_is_in_the_strings_tag(): void
    {
        $listed = array_keys(\IspaTech\Element\Blade\Support::JS_STRINGS);
        foreach (glob(__DIR__.'/../../alpine/src/*.ts') as $file) {
            preg_match_all("/uiString\('([a-z.\-_]+)'/", (string) file_get_contents($file), $matches);
            foreach ($matches[1] as $key) {
                $this->assertContains($key, $listed, basename($file).": uiString('{$key}') is not in Support::JS_STRINGS");
            }
        }
    }
}
