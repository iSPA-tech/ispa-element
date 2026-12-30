#!/usr/bin/env php
<?php

/**
 * Renders the Blade examples of the docs app to static pages, so the Playwright gate checks them like the Vue
 * examples: apps/docs/src/blade/<id>/<name>.blade.php -> apps/docs/public/blade/<id>/<name>.html.
 *
 * Each page loads the docs stylesheet through the dev server (src/blade-page.ts), then the element Alpine plugin
 * as its IIFE file and Alpine as a static script, the way a site without a bundler does. Run `pnpm build` first:
 * the IIFE file comes from packages/alpine/dist.
 *
 * An example sets its language with a comment of its own near the top: {{-- lang: vi --}}. The default is `en`.
 */

use Illuminate\Support\Facades\Blade;
use IspaTech\Element\Blade\ElementServiceProvider;
use Orchestra\Testbench\Foundation\Application;

$package = dirname(__DIR__);
$repository = dirname($package, 2);
$source = $repository.'/apps/docs/src/blade';
$target = $repository.'/apps/docs/public/blade';

require $package.'/vendor/autoload.php';

$scripts = [
    'element-alpine.iife.js' => $repository.'/packages/alpine/dist/element-alpine.iife.js',
    'alpine.min.js' => $repository.'/apps/docs/node_modules/alpinejs/dist/cdn.min.js',
];
foreach ($scripts as $name => $file) {
    if (! is_file($file)) {
        fwrite(STDERR, "Missing {$file}. Run `pnpm install` and `pnpm build` first.\n");
        exit(1);
    }
}

$app = Application::create(options: ['extra' => ['providers' => [ElementServiceProvider::class]]]);

// Start from an empty folder, so a deleted example leaves no page behind.
if (is_dir($target)) {
    $entries = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($target, FilesystemIterator::SKIP_DOTS), RecursiveIteratorIterator::CHILD_FIRST);
    foreach ($entries as $entry) {
        $entry->isDir() ? rmdir($entry->getPathname()) : unlink($entry->getPathname());
    }
}
@mkdir($target, 0777, true);
foreach ($scripts as $name => $file) {
    copy($file, $target.'/'.$name);
}

/** The page around a rendered Blade file: the docs stylesheet, the element Alpine plugin and Alpine. */
$page = function (string $blade, string $lang, string $title) use ($app): string {
    $app->setLocale($lang);
    $body = trim(Blade::render($blade));
    $toast = trim(Blade::render('<x-ispa::toast />'));
    $strings = trim(Blade::render('<x-ispa::strings />'));
    $title = htmlspecialchars($title);

    return <<<HTML
    <!doctype html>
    <html lang="{$lang}">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{$title} · iSPA Element docs</title>
        <script type="module" src="/src/blade-page.ts"></script>
        <script defer src="/blade/element-alpine.iife.js"></script>
        <script defer src="/blade/alpine.min.js"></script>
      </head>
      <body>
        <main data-example-root class="min-h-screen bg-bg text-ink">
    {$body}
        </main>
        <!-- One toast host for the page, outside the example root: it is fixed to the viewport. -->
    {$toast}
    {$strings}
      </body>
    </html>

    HTML;
};

$count = 0;
foreach (glob($source.'/*/*.blade.php') as $file) {
    $id = basename(dirname($file));
    $name = basename($file, '.blade.php');
    $blade = file_get_contents($file);
    $lang = preg_match('/^\{\{--\s*lang:\s*([A-Za-z-]+)\s*--\}\}$/m', $blade, $match) ? $match[1] : 'en';

    @mkdir("{$target}/{$id}", 0777, true);
    file_put_contents("{$target}/{$id}/{$name}.html", $page($blade, $lang, "{$id}/{$name} (Blade)"));
    $count++;
}

// The pages of packages/gate/src/behaviour.spec.ts (`pnpm gate:behaviour`). They are not examples, so the gate of the examples does not see them.
@mkdir("{$target}/behaviour", 0777, true);
foreach (glob($repository.'/apps/docs/src/behaviour/*.blade.php') as $file) {
    $name = basename($file, '.blade.php');
    file_put_contents("{$target}/behaviour/{$name}.html", $page(file_get_contents($file), 'en', "behaviour/{$name} (Blade)"));
}

// The pages of packages/gate/src/data-integrity.spec.ts (`pnpm gate:data-integrity`), with the script that notes what a form sends. The page with several
// forms is rendered a second time as Laravel does after it refused the first form: with its input and its errors in the session.
@mkdir("{$target}/data-integrity", 0777, true);
foreach (glob($repository.'/apps/docs/src/data-integrity/*.blade.php') as $file) {
    $name = basename($file, '.blade.php');
    $blade = file_get_contents($file)."\n<iframe name=\"sink\" title=\"Answer of the form\" hidden></iframe>\n<script type=\"module\" src=\"/src/data-integrity/record.ts\"></script>\n";
    file_put_contents("{$target}/data-integrity/{$name}.html", $page($blade, 'en', "data-integrity/{$name} (Blade)"));
    if ($name === 'two-forms') {
        session()->flashInput(['reason' => 'x', 'copies' => '7', '_ispa_form' => 'form-1']);
        $errors = (new Illuminate\Support\ViewErrorBag)->put('default', new Illuminate\Support\MessageBag(['reason' => 'Say more']));
        session()->flash('errors', $errors);
        request()->setLaravelSession(session()->driver());
        view()->share('errors', $errors);
        file_put_contents("{$target}/data-integrity/{$name}-refused.html", $page($blade, 'en', "data-integrity/{$name}, refused (Blade)"));
        session()->flush();
        view()->share('errors', new Illuminate\Support\ViewErrorBag);
    }
}

// The pages of packages/gate/src/embed-privacy.spec.ts, a second time as a site with the YouTube picture turned off renders them.
config(['ispa-element.embed.youtube_poster' => false]);
foreach (glob($repository.'/apps/docs/src/behaviour/embed-privacy*.blade.php') as $file) {
    $name = basename($file, '.blade.php');
    file_put_contents("{$target}/behaviour/{$name}.site-off.html", $page(file_get_contents($file), 'en', "behaviour/{$name}, YouTube picture off (Blade)"));
}

echo "Rendered {$count} Blade examples to apps/docs/public/blade\n";
