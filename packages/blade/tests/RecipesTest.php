<?php

namespace IspaTech\Element\Blade\Tests;

/** The samples of `docs/forms.md` are the ones of the page that the browser tests use, so a sample in the guide is one that runs. */
class RecipesTest extends TestCase
{
    public function test_the_samples_of_the_guide_are_those_of_the_page_that_runs(): void
    {
        $flat = fn (string $text): string => trim((string) preg_replace('/\s+/', ' ', $text));
        $guide = (string) file_get_contents(__DIR__.'/../docs/forms.md');
        $page = $flat((string) file_get_contents(__DIR__.'/Laravel/views/recipes.blade.php'));
        preg_match_all('/```blade\n(.*?)```/s', substr($guide, (int) strpos($guide, '## The error of another name')), $samples);

        $this->assertCount(4, $samples[1]);
        foreach ($samples[1] as $sample) {
            $this->assertStringContainsString($flat($sample), $page);
        }
    }
}
