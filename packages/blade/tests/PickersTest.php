<?php

namespace IspaTech\Element\Blade\Tests;

use Illuminate\Support\MessageBag;
use Illuminate\Support\ViewErrorBag;
use IspaTech\Element\Blade\Pickers;
use PHPUnit\Framework\Attributes\DataProvider;

class PickersTest extends TestCase
{
    /** The last request's input, as a redirect back leaves it: flashed to the session the request reads. */
    private function flashOld(array $input): void
    {
        $store = $this->app['session.store'];
        $store->flashInput($input);
        request()->setLaravelSession($store);
    }

    private function failWith(string $name): void
    {
        view()->share('errors', (new ViewErrorBag)->put('default', new MessageBag([$name => ['The field is wrong.']])));
    }

    /** @return array<string, array{0: string}> */
    public static function pickers(): array
    {
        return ['date-picker' => ['date-picker'], 'range-picker' => ['range-picker'], 'time-picker' => ['time-picker'], 'time-range-picker' => ['time-range-picker']];
    }

    private function inputs(string $html): \DOMNodeList
    {
        return $this->dom($html)->query('//input[@type="text"]');
    }

    #[DataProvider('pickers')]
    public function test_renders_closed_with_its_panel_and_no_hidden_input(string $id): void
    {
        $html = $this->render("<x-ispa::{$id} name=\"when\" />");
        $dom = $this->dom($html);

        $this->assertStringNotContainsString('x-cloak', $html);
        $this->assertGreaterThanOrEqual(1, $this->inputs($html)->length);
        // The panel is in the DOM and closed; the posted value is the text input's own (Alpine adds a hidden input).
        $panel = $dom->query('//*[@data-part="panel"]')->item(0);
        $this->assertNotNull($panel);
        $this->assertTrue($panel->hasAttribute('hidden'));
        $this->assertSame('dialog', $panel->getAttribute('role'));
        $this->assertSame(0, $dom->query('//input[@type="hidden"]')->length);
        $this->assertStringContainsString('x-data="ispa', $html);
    }

    public function test_picker_posts_the_formatted_value_without_javascript(): void
    {
        $date = $this->inputs($this->render('<x-ispa::date-picker name="when" model-value="2026-12-14" />'))->item(0);
        $this->assertSame('when', $date->getAttribute('name'));
        $this->assertSame('2026-12-14', $date->getAttribute('value'));
        $this->assertSame('text', $date->getAttribute('type'));

        // The text is in `format`; a server parses it with the same format.
        $shown = $this->inputs($this->render('<x-ispa::date-picker name="when" model-value="2026-12-14" format="DD/MM/YYYY" />'))->item(0);
        $this->assertSame('14/12/2026', $shown->getAttribute('value'));
        $this->assertSame('when', $shown->getAttribute('name'));

        $withTime = $this->inputs($this->render('<x-ispa::date-picker name="at" model-value="2026-12-14 09:05:00" show-time />'))->item(0);
        $this->assertSame('2026-12-14 09:05:00', $withTime->getAttribute('value'));

        $month = $this->inputs($this->render('<x-ispa::date-picker name="m" model-value="2026-03-01" picker="month" />'))->item(0);
        $this->assertSame('2026-03', $month->getAttribute('value'));

        $time = $this->inputs($this->render('<x-ispa::time-picker name="at" model-value="09:05:00" format="HH:mm" />'))->item(0);
        $this->assertSame('09:05', $time->getAttribute('value'));
        $this->assertSame('at', $time->getAttribute('name'));

        $twelve = $this->inputs($this->render('<x-ispa::time-picker name="at" model-value="15:05:00" format="hh:mm A" />'))->item(0);
        $this->assertSame('03:05 PM', $twelve->getAttribute('value'));
    }

    public function test_range_picker_posts_two_values(): void
    {
        $inputs = $this->inputs($this->render('<x-ispa::range-picker name="stay" :model-value="[\'2026-12-01\', \'2026-12-09\']" />'));
        $this->assertSame(2, $inputs->length);
        $this->assertSame(['stay[0]', 'stay[1]'], [$inputs->item(0)->getAttribute('name'), $inputs->item(1)->getAttribute('name')]);
        $this->assertSame(['2026-12-01', '2026-12-09'], [$inputs->item(0)->getAttribute('value'), $inputs->item(1)->getAttribute('value')]);

        $times = $this->inputs($this->render('<x-ispa::time-range-picker name="open" :model-value="[\'08:00:00\', \'17:30:00\']" format="HH:mm" />'));
        $this->assertSame(['open[0]', 'open[1]'], [$times->item(0)->getAttribute('name'), $times->item(1)->getAttribute('name')]);
        $this->assertSame(['08:00', '17:30'], [$times->item(0)->getAttribute('value'), $times->item(1)->getAttribute('value')]);
    }

    public function test_the_other_formats_to_type_reach_the_script(): void
    {
        foreach (['date-picker', 'range-picker'] as $tag) {
            $html = $this->render('<x-ispa::'.$tag.' name="when" format="D MMM YYYY" :input-formats="[\'D/M/YYYY\', \'YYYYMMDD\']" />');
            $this->assertStringContainsString('"inputFormats":["D\/M\/YYYY","YYYYMMDD"]', html_entity_decode($html));
        }
        $this->assertStringContainsString('"inputFormats":[]', html_entity_decode($this->render('<x-ispa::date-picker name="when" />')));
    }

    public function test_vietnamese_page_shows_day_first_and_keeps_the_value_format(): void
    {
        $this->app->setLocale('vi');
        $html = $this->render('<x-ispa::date-picker name="when" model-value="2026-12-14" />');
        $this->assertSame('14/12/2026', $this->inputs($html)->item(0)->getAttribute('value'));
        // Alpine reads the formats from the config: the posted value stays ISO.
        $this->assertStringContainsString('&quot;valueFormat&quot;:&quot;YYYY-MM-DD&quot;', $html);
        $this->assertStringContainsString('&quot;format&quot;:&quot;DD\/MM\/YYYY&quot;', $html);
        $this->assertSame('Chọn ngày', $this->inputs($html)->item(0)->getAttribute('placeholder'));
    }

    public function test_refills_from_old_input_and_prefers_it_to_the_model(): void
    {
        $this->flashOld(['when' => '2026-11-02', 'stay' => ['2026-01-01', '2026-01-09'], 'at' => '08:15:00', 'open' => ['06:00:00', '07:00:00']]);

        $this->assertSame('2026-11-02', $this->inputs($this->render('<x-ispa::date-picker name="when" model-value="2026-12-14" />'))->item(0)->getAttribute('value'));
        // What a form without JavaScript posted is the formatted text: it is kept.
        $this->assertSame('02/11/2026', $this->inputs($this->render('<x-ispa::date-picker name="when" format="DD/MM/YYYY" />'))->item(0)->getAttribute('value'));

        $range = $this->inputs($this->render('<x-ispa::range-picker name="stay" :model-value="[\'2026-12-01\', \'2026-12-09\']" />'));
        $this->assertSame(['2026-01-01', '2026-01-09'], [$range->item(0)->getAttribute('value'), $range->item(1)->getAttribute('value')]);

        $this->assertSame('08:15:00', $this->inputs($this->render('<x-ispa::time-picker name="at" model-value="09:05:00" />'))->item(0)->getAttribute('value'));

        $times = $this->inputs($this->render('<x-ispa::time-range-picker name="open" />'));
        $this->assertSame(['06:00:00', '07:00:00'], [$times->item(0)->getAttribute('value'), $times->item(1)->getAttribute('value')]);
    }

    public function test_old_text_that_is_already_in_the_display_format_is_kept(): void
    {
        $this->flashOld(['when' => '25/12/2026', 'bad' => 'next friday']);
        $this->assertSame('25/12/2026', $this->inputs($this->render('<x-ispa::date-picker name="when" format="DD/MM/YYYY" />'))->item(0)->getAttribute('value'));
        // Text that is no date is shown as typed, so the person can fix it.
        $this->assertSame('next friday', $this->inputs($this->render('<x-ispa::date-picker name="bad" />'))->item(0)->getAttribute('value'));
    }

    public function test_error_bag_sets_the_invalid_state_and_points_at_the_message(): void
    {
        $this->failWith('when');
        $date = $this->inputs($this->render('<x-ispa::date-picker name="when" />'))->item(0);
        $this->assertSame('true', $date->getAttribute('aria-invalid'));
        $this->assertSame('ispa-error-when', $date->getAttribute('aria-describedby'));
        $this->assertStringContainsString('inset-ring-danger', $this->dom($this->render('<x-ispa::date-picker name="when" />'))->query('//*[@data-part="field"]')->item(0)->getAttribute('class'));

        $this->assertSame('true', $this->inputs($this->render('<x-ispa::time-picker name="when" />'))->item(0)->getAttribute('aria-invalid'));
        $range = $this->inputs($this->render('<x-ispa::range-picker name="when" />'));
        $this->assertSame(['true', 'true'], [$range->item(0)->getAttribute('aria-invalid'), $range->item(1)->getAttribute('aria-invalid')]);
        $times = $this->inputs($this->render('<x-ispa::time-range-picker name="when" />'));
        $this->assertSame('true', $times->item(1)->getAttribute('aria-invalid'));

        $this->assertFalse($this->inputs($this->render('<x-ispa::date-picker name="other" />'))->item(0)->hasAttribute('aria-invalid'));
    }

    public function test_error_on_one_end_of_a_range_marks_that_picker(): void
    {
        $this->failWith('stay.1');
        $range = $this->inputs($this->render('<x-ispa::range-picker name="stay" />'));
        $this->assertSame('true', $range->item(1)->getAttribute('aria-invalid'));
        $this->assertSame('ispa-error-stay-1', $range->item(1)->getAttribute('aria-describedby'));
    }

    #[DataProvider('pickers')]
    public function test_two_instances_get_distinct_ids(string $id): void
    {
        $dom = $this->dom($this->render("<x-ispa::{$id} name=\"a\" /><x-ispa::{$id} name=\"b\" />"));
        $panels = $dom->query('//*[@data-part="panel"]');
        $this->assertSame(2, $panels->length);
        $ids = [$panels->item(0)->getAttribute('id'), $panels->item(1)->getAttribute('id')];
        $this->assertNotSame($ids[0], $ids[1]);
        $this->assertNotSame('', $ids[0]);
        $controls = array_map(fn ($el) => $el->getAttribute('aria-controls'), iterator_to_array($dom->query('//input[@aria-controls]')));
        $this->assertSame([], array_diff(array_filter($controls), $ids));

        $fieldIds = array_map(fn ($el) => $el->getAttribute('id'), iterator_to_array($dom->query('//input[@id]')));
        $this->assertSame($fieldIds, array_values(array_unique($fieldIds)));
        // Every id on the page is unique, including the ones inside the panel.
        $all = array_map(fn ($el) => $el->getAttribute('id'), iterator_to_array($dom->query('//*[@id]')));
        $this->assertSame($all, array_values(array_unique($all)));
    }

    public function test_date_panel_has_the_calendar_chrome_with_translated_labels(): void
    {
        $dom = $this->dom($this->render('<x-ispa::date-picker name="when" />'));
        $label = fn (string $part) => $dom->query("//*[@data-part=\"{$part}\"]")->item(0)?->getAttribute('aria-label');
        $this->assertSame('Previous year', $label('prev-year'));
        $this->assertSame('Previous month', $label('prev-month'));
        $this->assertSame('Next month', $label('next-month'));
        $this->assertSame('Next year', $label('next-year'));
        $this->assertSame('Today', trim($dom->query('//*[@data-part="today"]')->item(0)->textContent));
        $this->assertSame('Select date', $this->inputs($this->render('<x-ispa::date-picker />'))->item(0)->getAttribute('placeholder'));
        $this->assertSame(0, $dom->query('//*[@data-part="ok"]')->length);

        $this->app->setLocale('vi');
        $vi = $this->dom($this->render('<x-ispa::date-picker name="when" />'));
        $this->assertSame('Năm trước', $vi->query('//*[@data-part="prev-year"]')->item(0)->getAttribute('aria-label'));
        $this->assertSame('Hôm nay', trim($vi->query('//*[@data-part="today"]')->item(0)->textContent));
    }

    public function test_alpine_config_carries_the_disabled_dates_and_the_bounds(): void
    {
        $html = $this->render('<x-ispa::date-picker name="when" :disabled-dates="[\'2026-12-25\', [\'2026-12-28\', \'2027-01-02\'], \'nonsense\']" min="2026-12-01" max="2027-03-31" />');
        $config = $this->config($html);
        $this->assertSame(['2026-12-25', ['2026-12-28', '2027-01-02']], $config['disabledDates']);
        $this->assertSame('2026-12-01', $config['min']);
        $this->assertSame('2027-03-31', $config['max']);
        $this->assertFalse($config['range']);
        $this->assertSame('date', $config['picker']);
    }

    public function test_show_time_and_presets_render_in_the_panel(): void
    {
        $dom = $this->dom($this->render('<x-ispa::date-picker name="when" :show-time="[\'minuteStep\' => 15]" :presets="[[\'label\' => \'Next week\', \'value\' => \'2026-12-21\']]" />'));
        $this->assertSame(1, $dom->query('//*[@data-part="time"]')->length);
        $this->assertSame(1, $dom->query('//*[@data-part="ok"]')->length);
        $this->assertSame('Next week', trim($dom->query('//*[@data-part="preset"]')->item(0)->textContent));
        $this->assertSame('Presets', $dom->query('//*[@data-part="presets"]')->item(0)->getAttribute('aria-label'));

        $plain = $this->dom($this->render('<x-ispa::date-picker name="when" />'));
        $this->assertSame(0, $plain->query('//*[@data-part="time"]')->length);
        $this->assertSame(0, $plain->query('//*[@data-part="presets"]')->length);
    }

    public function test_time_panel_has_translated_column_labels_and_footer(): void
    {
        $dom = $this->dom($this->render('<x-ispa::time-picker name="at" />'));
        $panel = $dom->query('//*[@data-part="panel"]')->item(0);
        $this->assertSame('Hour', $panel->getAttribute('data-label-hour'));
        $this->assertSame('Minute', $panel->getAttribute('data-label-minute'));
        $this->assertSame('Now', trim($dom->query('//*[@data-part="now"]')->item(0)->textContent));
        $this->assertSame('OK', trim($dom->query('//*[@data-part="ok"]')->item(0)->textContent));
        $this->assertSame('Select time', $this->inputs($this->render('<x-ispa::time-picker />'))->item(0)->getAttribute('placeholder'));
        $ranges = $this->inputs($this->render('<x-ispa::time-range-picker />'));
        $this->assertSame(['Start time', 'End time'], [$ranges->item(0)->getAttribute('placeholder'), $ranges->item(1)->getAttribute('placeholder')]);
        $dates = $this->inputs($this->render('<x-ispa::range-picker />'));
        $this->assertSame(['Start date', 'End date'], [$dates->item(0)->getAttribute('aria-label'), $dates->item(1)->getAttribute('aria-label')]);
    }

    #[DataProvider('pickers')]
    public function test_class_goes_to_the_root_and_other_attributes_to_the_input(string $id): void
    {
        $html = $this->render("<x-ispa::{$id} name=\"n\" class=\"mt-8 w-64\" data-test=\"yes\" aria-label=\"Pick\" disabled />");
        $root = $this->root($html);
        $this->assertContains('mt-8', explode(' ', $root->getAttribute('class')));
        $this->assertContains('w-64', explode(' ', $root->getAttribute('class')));
        $this->assertNotContains('w-48', explode(' ', $root->getAttribute('class')));
        $this->assertFalse($root->hasAttribute('data-test'));
        $input = $this->inputs($html)->item(0);
        $this->assertSame('yes', $input->getAttribute('data-test'));
        $this->assertTrue($input->hasAttribute('disabled'));
    }

    public function test_formatter_and_parser_match_the_javascript_ones(): void
    {
        $d = Pickers::parse('2026-12-14 15:05:09', 'YYYY-MM-DD HH:mm:ss');
        $this->assertSame('14/12/26 03:05:09 PM [W51]', Pickers::format($d, 'DD/MM/YY hh:mm:ss A [[W]W]', 'en'));
        $this->assertSame('2026-Q4', Pickers::format($d, 'YYYY-[Q]Q', 'en'));
        $this->assertSame('tháng 12', Pickers::format($d, 'MMMM', 'vi'));
        $this->assertNull(Pickers::parse('2026-02-31', 'YYYY-MM-DD'));
        $this->assertNull(Pickers::parse('25:99', 'HH:mm'));
        $this->assertNull(Pickers::parse('13:00 PM', 'hh:mm A'));
        $this->assertNull(Pickers::parse('2026-W50', 'GGGG-[W]WW'));
        $this->assertSame('2026-W01', Pickers::format(Pickers::parse('2025-12-29', 'YYYY-MM-DD'), 'GGGG-[W]WW', 'en'));
        // A date object from the page (an Eloquent date cast) shows and posts like its text.
        $this->assertSame(['text' => '14/12/2026', 'value' => '2026-12-14'], Pickers::text($d, 'YYYY-MM-DD', 'DD/MM/YYYY'));
        $this->assertSame('2026-04-01', Pickers::parse('2026-Q2', 'YYYY-[Q]Q')->format('Y-m-d'));
    }

    /** @return array<string, mixed> */
    private function config(string $html): array
    {
        $this->assertSame(1, preg_match('/x-data="ispa(?:Date|Time)Picker\((.*?)\)"/s', $html, $m), 'no x-data config');

        return json_decode(html_entity_decode($m[1]), true);
    }

    public function test_the_time_range_tells_the_script_what_to_do_with_an_end_before_the_start(): void
    {
        $config = fn (string $attributes) => $this->root($this->render("<x-ispa::time-range-picker {$attributes} />"))->getAttribute('x-data');
        $plain = $config('');
        $this->assertStringNotContainsString('autoSwap', $plain);
        $this->assertStringNotContainsString('allowOvernight', $plain);
        $this->assertStringContainsString('"autoSwap":false', $config(':auto-swap="false"'));
        $this->assertStringContainsString('"autoSwap":true', $config('auto-swap'));
        $this->assertStringContainsString('"allowOvernight":true', $config('allow-overnight'));

        // A value of the server in that order is marked before any script runs, and only when the swap is off.
        $late = ':model-value="[\'18:00:00\', \'09:00:00\']"';
        $refused = $this->dom($this->render("<x-ispa::time-range-picker {$late} :auto-swap=\"false\" />"));
        $end = $refused->query('//*[@data-part="end"]')->item(0);
        $error = $refused->query('//*[@data-part="error"]')->item(0);
        $this->assertSame('true', $end->getAttribute('aria-invalid'));
        $this->assertSame('The end is before the start', trim($error->textContent));
        $this->assertStringContainsString($error->getAttribute('id'), $end->getAttribute('aria-describedby'));
        $this->assertSame('', $refused->query('//*[@data-part="start"]')->item(0)->getAttribute('aria-invalid'));
        $overnight = $this->dom($this->render("<x-ispa::time-range-picker {$late} allow-overnight />"));
        $this->assertSame('', $overnight->query('//*[@data-part="end"]')->item(0)->getAttribute('aria-invalid'));
        $this->assertSame('Next day', trim($overnight->query('//*[@data-part="hint"]')->item(0)->textContent));
    }

    #[\PHPUnit\Framework\Attributes\DataProvider('pickers')]
    public function test_the_place_of_the_reason_is_there_from_the_start_with_the_texts_of_the_page(string $id): void
    {
        app()->setLocale('vi');
        $dom = $this->dom($this->render("<x-ispa::{$id} name=\"at\" />"));
        $line = $dom->query('//*[@data-part="error"]')->item(0);
        $this->assertSame(['', 'sr-only', 'polite'], [$line->textContent, $line->getAttribute('class'), $line->getAttribute('aria-live')]);
        $this->assertSame('Nhập theo định dạng {format}', $line->getAttribute('data-label-invalid'));
        $this->assertSame(str_starts_with($id, 'time') ? 'Nhập đủ giờ bắt đầu và giờ kết thúc' : 'Nhập đủ ngày bắt đầu và ngày kết thúc', $line->getAttribute('data-label-incomplete'));
        foreach (['blocked', 'choose', 'order'] as $name) {
            $this->assertStringNotContainsString('element.', $line->getAttribute("data-label-{$name}"));
            $this->assertNotSame('', $line->getAttribute("data-label-{$name}"));
        }
        $this->assertFalse($line->parentNode->hasAttribute('data-noted'));
    }

    public function test_the_views_name_every_class_for_a_refused_text(): void
    {
        // The Tailwind of a site scans `resources/views` and not `src`.
        $views = implode(' ', array_map('file_get_contents', [...glob(__DIR__.'/../resources/views/*/*.blade.php')]));
        $classes = explode(' ', implode(' ', [Pickers::ERROR, Pickers::ROOT, Pickers::FIELD_INVALID, ...array_values(Pickers::FIELD_NOTED)]));
        foreach ($classes as $class) {
            $this->assertMatchesRegularExpression('~(?<=[\s"\'])'.preg_quote($class, '~').'(?=[\s"\'])~', $views, $class);
        }
    }
}
