<?php

namespace IspaTech\Element\Blade\Tests\Laravel;

use Illuminate\Contracts\View\View;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

/**
 * The controller of the guide `docs/many-forms.md`: one page with a form in every row, all with the field `reason`. Nothing in it knows of the
 * `form-key` of the forms: Laravel flashes the key with the rest of the input.
 */
class ReviewController
{
    /** What a model would hold. */
    private const REQUESTS = [
        ['id' => 1, 'title' => 'New oven', 'reason' => 'Too expensive', 'notify' => ['owner']],
        ['id' => 2, 'title' => 'Second fridge', 'reason' => 'No room for it', 'notify' => ['owner']],
        ['id' => 3, 'title' => '<b>Knives</b>', 'reason' => 'We have enough', 'notify' => ['owner']],
    ];

    public function index(): View
    {
        return view('laravel::reviews', ['requests' => self::REQUESTS]);
    }

    public function reject(Request $request, int $id): RedirectResponse
    {
        // A refused request goes back with its errors and its input. A FormRequest and `validateWithBag()` do the same.
        $request->validate(['reason' => ['required', 'min:10'], 'notify' => ['array']]);

        return back()->with('status', "Request {$id} was rejected.");
    }
}
