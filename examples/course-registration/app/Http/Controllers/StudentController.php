<?php

namespace App\Http\Controllers;

use App\Http\Requests\StudentRequest;
use App\Models\Course;
use App\Models\EnrolmentEvent;
use App\Models\Student;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class StudentController
{
    public function index(Request $request)
    {
        $search = is_string($request->query('q')) ? $request->query('q') : '';
        $students = Student::matching($search)
            ->with(['enrolments' => fn ($enrolments) => $enrolments->whereNot('state', 'cancelled')->whereHas('course', fn ($course) => $course->whereNot('status', 'finished'))->with('course')])
            ->orderBy('search')->paginate(Student::PAGE_SIZE)->withQueryString();

        if ($students->currentPage() > $students->lastPage()) {
            return redirect($students->url($students->lastPage()));
        }

        return view('students.index', compact('students', 'search'));
    }

    /** From the enrol dialog of a course the address brings the course and what was typed. */
    public function create(Request $request)
    {
        $typed = is_string($request->query('name')) ? mb_substr($request->query('name'), 0, 80) : '';
        // What was typed can also be a telephone number.
        $isPhone = preg_match('/^[\d\s()+.-]+$/', $typed) === 1;

        return view('students.form', [
            'student' => new Student([$isPhone ? 'phone' : 'name' => $typed, 'language' => 'English']),
            'course' => is_string($request->query('course')) ? Course::firstWhere(['id' => $request->query('course'), 'status' => 'open']) : null,
        ]);
    }

    public function store(StudentRequest $request)
    {
        $student = Student::create($request->validated());
        $course = is_string($request->input('course')) ? Course::find($request->input('course')) : null;

        return $this->next($request, $course
            ? to_route('courses.show', $course)->with(['status' => "Added {$student->name}.", 'chosen' => $student->id])
            : to_route('students.show', $student)->with('status', "Added {$student->name}."));
    }

    public function show(Student $student)
    {
        $enrolments = $student->enrolments()->with('course')->get()->sortByDesc('course.starts_on');
        [$current, $past] = $enrolments->partition(fn ($enrolment) => $enrolment->state !== 'cancelled' && $enrolment->course->status !== 'finished');

        return view('students.show', [
            'student' => $student,
            'current' => $current,
            'past' => $past,
            // Where the student can be put on: open, and not on it yet.
            'courses' => Course::withSeats()->where('status', 'open')->whereNotIn('id', $current->pluck('course_id'))->orderBy('title')->orderBy('starts_on')->get(),
            'events' => EnrolmentEvent::whereRelation('enrolment', 'student_id', $student->id)->with('enrolment.course')->latest()->latest('id')->limit(6)->get(),
        ]);
    }

    public function edit(Student $student)
    {
        return view('students.form', ['student' => $student, 'course' => null]);
    }

    public function update(StudentRequest $request, Student $student)
    {
        $student->update($request->validated());

        return $this->next($request, to_route('students.show', $student)->with('status', "Saved {$student->name}."));
    }

    /** A script gets the address of the next page, a form without one the redirect. */
    private function next(Request $request, RedirectResponse $redirect)
    {
        return $request->expectsJson() ? ['url' => $redirect->getTargetUrl()] : $redirect;
    }
}
