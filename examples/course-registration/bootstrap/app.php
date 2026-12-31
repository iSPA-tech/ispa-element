<?php

use Illuminate\Database\QueryException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(web: __DIR__.'/../routes/web.php')
    ->withMiddleware(function (Middleware $middleware): void {})
    ->withExceptions(function (Exceptions $exceptions): void {
        // The database is missing, broken or busy. The page says so and offers to try again; the reason is for the developer only.
        $exceptions->render(fn (QueryException $exception, Request $request) => response()->view('errors.database', [
            'reason' => config('app.debug') ? $exception->getMessage() : '',
            // A page can be asked for again. A form was not saved, and its page is the one before.
            'retry' => $request->isMethod('GET') ? $request->fullUrl() : url()->previous(),
            'saving' => ! $request->isMethod('GET'),
        ], 503));
    })
    ->create();
