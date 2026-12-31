<?php

namespace App\Http\Controllers;

use App\Models\Course;
use App\Models\Enrolment;
use App\Models\Student;
use App\Registration;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class EnrolmentController
{
    public function __construct(private Registration $registration) {}

    /** A piece of HTML for the enrol dialog: the students that fit the text, as radio buttons. */
    public function search(Request $request, Course $course)
    {
        $question = is_string($request->query('q')) ? trim($request->query('q')) : '';

        return view('enrolments.results', [
            'course' => $course,
            'question' => $question,
            'students' => Student::matching($question)->with(['enrolments' => fn ($enrolments) => $enrolments->where('course_id', $course->id)])
                ->orderBy('search')->limit(7)->get(),
        ]);
    }

    /** From the page of a course. */
    public function storeForCourse(Request $request, Course $course)
    {
        $values = $request->validate(
            ['student_id' => ['bail', 'required', 'integer', 'exists:students,id'], 'state' => ['required', 'in:confirmed,waiting']],
            ['student_id.*' => 'Search for a student and choose one.', 'state.*' => 'Choose a seat or the waiting list.'],
        );

        return $this->enrol($request, $course, Student::findOrFail($values['student_id']), $values['state'], 'student_id');
    }

    /** From the page of a student. */
    public function storeForStudent(Request $request, Student $student)
    {
        $values = $request->validate(
            ['course_id' => ['bail', 'required', 'integer', 'exists:courses,id'], 'state' => ['required', 'in:confirmed,waiting']],
            ['course_id.*' => 'Choose a course.', 'state.*' => 'Choose a seat or the waiting list.'],
        );

        return $this->enrol($request, Course::findOrFail($values['course_id']), $student, $values['state'], 'course_id');
    }

    private function enrol(Request $request, Course $course, Student $student, string $state, string $field)
    {
        try {
            $enrolment = $this->registration->enrol($course, $student, $state, $field);
        } catch (ValidationException $refusal) {
            // The last seat has gone: the form comes back with the waiting list chosen.
            if ($refusal->validator->errors()->has('state')) {
                $request->merge(['state' => 'waiting']);
            }
            throw $refusal;
        }

        return back()->with('status', $enrolment->state === 'confirmed'
            ? "{$student->name} has a seat in {$course->title}."
            : "{$student->name} is number {$enrolment->place()} on the waiting list of {$course->title}.");
    }

    public function confirm(Enrolment $enrolment)
    {
        $this->registration->confirm($enrolment);

        return back()->with('status', "{$enrolment->student->name} has a seat in {$enrolment->course->title}.");
    }

    public function cancel(Enrolment $enrolment)
    {
        $this->registration->cancel($enrolment);

        return back()->with('status', "Cancelled: {$enrolment->student->name}, {$enrolment->course->title}.");
    }

    public function note(Request $request, Enrolment $enrolment)
    {
        $values = $request->validate(['note' => ['nullable', 'string', 'max:120']], ['note.max' => 'Keep the note under 120 characters.']);
        $this->registration->note($enrolment, $values['note'] ?? null);

        return back()->with('status', "Saved the note for {$enrolment->student->name}.");
    }
}
