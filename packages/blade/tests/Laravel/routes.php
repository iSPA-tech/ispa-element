<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Blade;
use Illuminate\Support\Facades\Route;
use Illuminate\Validation\ValidationException;
use IspaTech\Element\Blade\Tests\Laravel\ReviewController;

/** The routes and views of the small application, for the tests in PHP and for `index.php`. */
view()->addNamespace('laravel', __DIR__.'/views');
Blade::anonymousComponentPath(__DIR__.'/views/components', 'laravel');

Route::middleware('web')->group(function (): void {
    Route::get('reviews', [ReviewController::class, 'index']);
    Route::post('reviews/{id}', [ReviewController::class, 'reject'])->whereNumber('id');

    Route::get('listeners', fn () => view('laravel::listeners'));

    // The samples of the guide `docs/forms.md`.
    Route::get('recipes', fn () => view('laravel::recipes'));
    Route::post('recipes/bookings', function (Request $request) {
        $boat = $request->input('boat_id');
        // An error under a name that no field posts, as a rule for the whole booking gives it.
        throw_if($boat === '9', ValidationException::withMessages(['boat' => 'This boat is already booked.']));

        return back()->with('status', 'Saved: '.$boat.' on '.$request->input('day').'.');
    });
    Route::put('lists/{id}/shared', function (Request $request) {
        usleep(300_000);
        abort_if($request->header('X-Refuse') === '1', 403);

        return ['shared' => $request->boolean('shared')];
    });
    Route::post('lists/{id}/name', function () {
        usleep(700_000);

        return redirect('recipes')->with('status', 'Renamed.');
    });

    // Writes down each request that arrives, one line each, and answers after a moment, as a slow server does.
    $log = fn (string $run): string => sys_get_temp_dir().'/ispa-send-once-'.preg_replace('/\W/', '', $run).'.log';
    Route::get('send-once', fn (Request $request) => view('laravel::send-once', ['run' => $request->query('run', 'x'), 'answer' => $request->query('answer', 'page')]));
    Route::get('sent/{run}', fn (string $run) => is_file($log($run)) ? file($log($run), FILE_IGNORE_NEW_LINES) : []);
    Route::delete('sent/{run}', fn (string $run) => is_file($log($run)) && unlink($log($run)) ? 'removed' : 'none')->withoutMiddleware('web');
    Route::post('send', function (Request $request) use ($log) {
        file_put_contents($log($request->input('run')), $request->input('form').':'.$request->input('do')."\n", FILE_APPEND | LOCK_EX);
        usleep(500_000);

        return match ($request->input('answer')) {
            'nothing' => response()->noContent(),
            'error' => response('Not saved', 500),
            default => response('<title>Sent</title><p>Sent</p>'),
        };
    });
});
