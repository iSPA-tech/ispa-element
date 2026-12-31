<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class DeskController
{
    public function __invoke(Request $request)
    {
        $request->session()->put('desk', $request->validate(['desk' => ['required', Rule::in(config('centre.desk'))]])['desk']);

        return back()->with('status', "{$request->session()->get('desk')} is at the desk now.");
    }
}
