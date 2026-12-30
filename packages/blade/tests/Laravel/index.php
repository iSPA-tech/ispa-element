<?php

/**
 * A small Laravel application with the components, for a browser: requests, session, validation and redirects are real.
 * `PHP_CLI_SERVER_WORKERS=4 php -S 127.0.0.1:8010 packages/blade/tests/Laravel/index.php`, then open /reviews. Run `pnpm --filter @ispa-tech/element-alpine build` first.
 */

use Illuminate\Contracts\Http\Kernel;
use Illuminate\Http\Request;
use IspaTech\Element\Blade\ElementServiceProvider;
use Orchestra\Testbench\Foundation\Application;

$package = dirname(__DIR__, 2);
$scripts = [
    '/element-alpine.iife.js' => dirname($package).'/alpine/dist/element-alpine.iife.js',
    '/alpine.min.js' => dirname($package).'/alpine/node_modules/alpinejs/dist/cdn.min.js',
];
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if (isset($scripts[$path])) {
    header('Content-Type: text/javascript');
    readfile($scripts[$path]);

    return;
}

require $package.'/vendor/autoload.php';

$app = Application::create(options: ['extra' => ['providers' => [ElementServiceProvider::class]]]);
$app->useStoragePath(sys_get_temp_dir().'/ispa-element-laravel');
foreach (['views', 'sessions'] as $folder) {
    @mkdir($app->storagePath('framework/'.$folder), 0777, true);
}
config([
    'app.key' => 'base64:'.base64_encode(str_repeat('k', 32)),
    'app.debug' => true,
    'session.driver' => 'file',
    'session.files' => $app->storagePath('framework/sessions'),
    'view.compiled' => $app->storagePath('framework/views'),
]);
require __DIR__.'/routes.php';

$kernel = $app->make(Kernel::class);
$request = Request::capture();
$response = $kernel->handle($request)->send();
$kernel->terminate($request, $response);
