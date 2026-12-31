<?php

namespace App\Http\Controllers;

use App\Models\Course;
use App\Models\Enrolment;

class TodayController
{
    /** What needs a decision or a preparation today. Three questions, three lists. */
    public function __invoke()
    {
        return view('today', [
            'seatsToGive' => Course::withSeatToGive()->withSeats()->with('waiting.student')->orderBy('starts_on')->get(),
            'startingSoon' => Course::current()->withSeats()->startingFrom(today()->toDateString(), today()->addDays(6)->toDateString())
                ->orderBy('starts_on')->orderBy('starts_at')->get(),
            // One or two seats left, and nobody waiting: say so on the telephone.
            'almostFull' => Course::current()->withSeats()->where('status', 'open')->orderBy('starts_on')->get()
                ->filter(fn (Course $course) => $course->waiting_count === 0 && in_array($course->free(), [1, 2], true)),
            'waiting' => Enrolment::where('state', 'waiting')->whereHas('course', fn ($course) => $course->current())->count(),
        ]);
    }
}
