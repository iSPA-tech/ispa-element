<?php

// Renders the Blade patterns with the released package into public-blade/, one page for each state the tests look at.

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Blade;
use Illuminate\Support\MessageBag;
use Illuminate\Support\ViewErrorBag;
use IspaTech\Element\Blade\ElementServiceProvider;
use Orchestra\Testbench\Foundation\Application;

$root = dirname(__DIR__);
require $root.'/vendor/autoload.php';

$app = Application::create(options: ['extra' => ['providers' => [ElementServiceProvider::class]]]);
$patterns = $root.'/../../agent-skills/shared/patterns';
foreach (glob($patterns.'/*/blade') as $folder) {
    Blade::anonymousComponentPath($folder);
}
@mkdir($root.'/public-blade');

$people = array_map(fn (int $i) => ['name' => "Person {$i}", 'email' => "person{$i}@example.test"], range(1, 47));

// These use expressions that the Alpine build for a strict Content-Security-Policy cannot read. In the built site they are shown as
// the server rendered them, without behaviour (`build/catalog.mjs` says `live: false`).
$static = json_decode(file_get_contents($root.'/build/static-blade.json'), true);

$page = function (string $name, string $blade, array $data = [], array $errors = [], array $old = [], string $url = '/', bool $frame = false) use ($app, $root, $static): void {
    $request = Request::create($url);
    $session = $app['session']->driver('array');
    $session->start();
    $session->flashInput($old);
    $request->setLaravelSession($session);
    $app->instance('request', $request);
    $app['view']->share('errors', (new ViewErrorBag)->put('default', new MessageBag($errors)));
    $body = Blade::render($blade, $data);
    $strings = Blade::render('<x-ispa::strings />');
    $mode = in_array(preg_replace('/-(failed|refused)$/', '', $name), $static, true) ? ' data-static' : '';
    // A pattern that is the whole page has its own `main`.
    [$open, $close] = $frame ? ['', ''] : ['<main class="mx-auto max-w-3xl p-4">', '</main>'];
    file_put_contents($root."/public-blade/{$name}.html", <<<HTML
    <!doctype html>
    <html lang="en"{$mode}>
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Blade pattern: {$name}</title>
        <script type="module" src="/src/blade-main.ts"></script>
      </head>
      <body class="bg-bg text-ink">
    {$open}
    {$body}
    {$close}
    {$strings}
      </body>
    </html>
    HTML);
};

$page('status-badge', '<div class="flex flex-col items-start gap-4">@foreach (["active", "invited", "blocked", "archived", ""] as $status)<x-status-badge :status="$status" />@endforeach</div>');
$page('login', '<x-login-form action="/login" />');
$page('login-failed', '<x-login-form action="/login" />', errors: ['email' => ['These credentials do not match our records.']], old: ['email' => 'ada@example.test', 'remember' => 'on']);
$page('confirm-delete', '<div class="flex justify-between gap-2"><span>Ada Sample</span><x-delete-button action="/people/1" name="Ada Sample" /></div>');
$list = '<x-paged-list :rows="$rows" :total="$total" :page="$page" />';
$page('server-pagination', $list, ['rows' => array_slice($people, 10, 10), 'total' => 47, 'page' => 2], url: '/public-blade/server-pagination.html?page=2&q=a');
$page('server-pagination-empty', $list, ['rows' => [], 'total' => 0, 'page' => 1]);
$page('server-pagination-past', $list, ['rows' => [], 'total' => 47, 'page' => 9]);
$page('server-errors', '<x-profile-form action="/profile" />', errors: ['email' => ['This email is already used.'], 'plan' => ['Your plan is full.']], old: ['name' => 'Ada', 'email' => 'taken@example.test']);
$rows = array_map(fn (int $i) => ['id' => $i, 'name' => "Person {$i}", 'email' => "person{$i}@example.test", 'status' => ['active', 'invited', 'blocked'][$i % 3], 'joined' => "2026-0{$i}-15"], range(1, 5));
$rows[2] = ['name' => 'Cedar Sample-Featherstonehaugh', 'email' => 'cedar.sample-featherstonehaugh.of.the.northern.valleys@example.test'] + $rows[2];
$edit = fn (array $row) => '/people/'.$row['id'];
$page('responsive-table', '<x-scroll-table :rows="$rows" :edit="$edit" />', ['rows' => $rows, 'edit' => $edit]);
$page('responsive-table-cards', '<x-table-or-cards :rows="$rows" :edit="$edit" />', ['rows' => $rows, 'edit' => $edit]);
$page('responsive-table-cards-none', '<x-table-or-cards :rows="$rows" :edit="$edit" />', ['rows' => [], 'edit' => $edit]);
// A new record and two stored ones, as a list has them; then the page after the second one was refused.
$dialogs = '<h1>People</h1><x-person-dialog action="/people" />@foreach ($people as $person)<x-person-dialog :action="\'/people/\'.$person[\'id\']" :person="$person" />@endforeach';
$two = ['people' => [['id' => 1, 'name' => 'Ada Sample', 'email' => 'ada@example.test'], ['id' => 2, 'name' => 'Briar Sample', 'email' => 'briar@example.test']]];
$page('create-edit-dialog', $dialogs, $two);
$page('create-edit-dialog-refused', $dialogs, $two, errors: ['email' => ['This email is already used.'], 'plan' => ['Your plan is full.']], old: ['_ispa_form' => 'person-2', 'name' => 'Briar Changed', 'email' => 'taken@example.test']);

$page('no-access-and-error', '<x-error-state status="403" />');
$page('no-access-and-error-500', '<x-error-state status="500" reference="req-7f3a9c" />');
$found = [['name' => 'Briar Sample', 'status' => 'invited'], ['name' => 'Elm Sample', 'status' => 'invited']];
$filtered = '<x-filtered-list action="/public-blade/search-filters-url.html" :rows="$rows" :q="request()->query(\'q\', \'\')" :status="request()->query(\'status\', \'\')" />';
$page('search-filters-url', $filtered, ['rows' => $found], url: '/public-blade/search-filters-url.html?q=a&status=invited');
$page('search-filters-url-empty', $filtered, ['rows' => []], url: '/public-blade/search-filters-url.html?q=zz');
$page('list-states', '<x-record-list :rows="$rows" />', ['rows' => array_slice($rows, 0, 4)]);
$page('list-states-empty', '<x-record-list :rows="[]" />');
$page('list-states-failed', '<x-record-list :rows="[]" :failed="true" retry="/public-blade/list-states.html" />');
$guarded = '<x-guarded-form action="/profile" name="Ada Sample" />';
$page('unsaved-changes', $guarded);
$page('unsaved-changes-refused', $guarded, errors: ['name' => ['Enter a shorter name.']], old: ['name' => 'Ada Changed']);
$menu = array_map(fn (string $label) => ['key' => strtolower($label), 'label' => $label, 'href' => '/public-blade/responsive-admin-page.html#'.strtolower($label)], ['Overview', 'People', 'Settings']);
$page('responsive-admin-page', '<x-admin-shell :items="$menu" current="people"><x-slot:actions><x-ispa::button variant="primary">New person</x-ispa::button><x-ispa::button>Export</x-ispa::button></x-slot:actions><table class="w-full text-sm"><tbody>@foreach ($rows as $row)<tr class="border-b border-border"><td class="py-2 pe-3">{{ $row["name"] }}</td><td class="py-2 pe-3">{{ $row["status"] }}</td><td class="py-2 whitespace-nowrap">{{ $row["joined"] }}</td></tr>@endforeach</tbody></table></x-admin-shell>', ['menu' => $menu, 'rows' => $rows], frame: true);

echo "rendered\n";
