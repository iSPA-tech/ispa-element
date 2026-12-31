<?php

// Renders the Blade code of every combination with the released package: <folder>/blade-code.json to <folder>/blade/<component>.json.
// It is the code that the playground shows, so a combination that Blade cannot render stops the build.

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Blade;
use Illuminate\Support\ViewErrorBag;
use IspaTech\Element\Blade\ElementServiceProvider;
use Orchestra\Testbench\Foundation\Application;

require dirname(__DIR__).'/vendor/autoload.php';

error_reporting(E_ALL);
set_error_handler(function (int $level, string $message, string $file, int $line): bool {
    if (error_reporting() & $level) {
        throw new ErrorException($message, 0, $level, $file, $line);
    }

    return false;
});

$folder = $argv[1];
$app = Application::create(options: ['extra' => ['providers' => [ElementServiceProvider::class]]]);
$request = Request::create('/');
$session = $app['session']->driver('array');
$session->start();
// `@csrf` writes the token into the page. This one opens nothing.
$session->put('_token', 'example');
$request->setLaravelSession($session);
$app->instance('request', $request);
$app['view']->share('errors', new ViewErrorBag);

// The package draws a new part of its ids for every request (`ispa-select-67f8ee-301`). Here the same source gives the same file.
$steady = function (string $html): string {
    $seen = [];

    return preg_replace_callback('/-([0-9a-f]{6}-\d+)(?![\w])/', function (array $match) use (&$seen): string {
        $seen[$match[1]] ??= count($seen) + 1;

        return '-'.$seen[$match[1]];
    }, $html);
};

$total = 0;
foreach (json_decode(file_get_contents($folder.'/blade-code.json'), true, flags: JSON_THROW_ON_ERROR) as $component => $sources) {
    $pages = array_map(fn (string $code): string => $steady(trim(Blade::render($code, deleteCachedView: true))), $sources);
    $json = json_encode($pages, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    file_put_contents("{$folder}/blade/{$component}.json", $json);
    $total += count($pages);
    printf("%-12s %4d combinations, %4d kB (gzip %d kB)\n", $component, count($pages), strlen($json) / 1024, strlen(gzencode($json)) / 1024);
}
echo "{$total} Blade examples\n";
