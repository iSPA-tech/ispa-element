<?php

namespace App\Http\Controllers;

use App\Http\Requests\CourseRequest;
use App\Models\Course;
use App\Models\EnrolmentEvent;
use App\Models\Student;
use App\Registration;
use App\Support\Term;
use Illuminate\Http\Request;

class CourseController
{
    public function index(Request $request)
    {
        // The address can hold anything (`?q[]=1`), so only what is known is taken from it.
        $search = is_string($request->query('q')) ? $request->query('q') : '';
        $status = isset(Course::STATUSES[$key = is_string($request->query('status')) ? $request->query('status') : '']) ? $key : '';
        $term = Term::fromKey($request->query('term'));

        $courses = Course::withSeats()->matching($search)
            ->when($status !== '', fn ($query) => $query->where('status', $status))
            ->when($term, fn ($query) => $query->startingFrom(...$term->days()))
            ->orderByRaw("case status when 'open' then 1 when 'closed' then 2 when 'draft' then 3 else 4 end")
            ->orderBy('starts_on')->orderBy('id')
            ->paginate(Course::PAGE_SIZE)->withQueryString();

        if ($courses->currentPage() > $courses->lastPage()) {
            return redirect($courses->url($courses->lastPage()));
        }

        $terms = Course::orderByDesc('starts_on')->pluck('starts_on')->map(Term::of(...))->unique(fn (Term $term) => $term->key())->values();

        return view('courses.index', compact('courses', 'terms', 'search', 'status', 'term'));
    }

    public function create()
    {
        return view('courses.form', ['course' => new Course(['status' => 'draft', 'capacity' => 12, 'starts_at' => '18:00', 'ends_at' => '19:30'])]);
    }

    public function store(CourseRequest $request)
    {
        $course = Course::create($request->values());

        return to_route('courses.show', $course)->with('status', "Added {$course->title}.");
    }

    public function show(Course $course)
    {
        return view('courses.show', [
            'course' => $course->loadCount(['confirmed', 'waiting']),
            'confirmed' => $course->confirmed()->with('student')->get()->sortBy('student.search')->values(),
            'waiting' => $course->waiting()->with('student')->get(),
            'cancelled' => $course->enrolments()->where('state', 'cancelled')->with('student')->latest('updated_at')->get(),
            'events' => EnrolmentEvent::whereRelation('enrolment', 'course_id', $course->id)->with('enrolment.student')->latest()->latest('id')->limit(6)->get(),
            // The dialog starts with this student: just added from here, or chosen in a form that was refused.
            'chosen' => Student::find(old('student_id', session('chosen'))),
        ]);
    }

    public function edit(Course $course)
    {
        return $course->status === 'finished'
            ? to_route('courses.show', $course)
            : view('courses.form', compact('course'));
    }

    public function update(CourseRequest $request, Course $course, Registration $registration)
    {
        $course = $registration->changeCourse($course, $request->values());

        return to_route('courses.show', $course)->with('status', "Saved {$course->title}.");
    }

    /** The sheet for the teacher, to print or to show. */
    public function sheet(Course $course)
    {
        return view('courses.sheet', [
            'course' => $course,
            'confirmed' => $course->confirmed()->with('student')->get()->sortBy('student.search')->values(),
        ]);
    }
}
