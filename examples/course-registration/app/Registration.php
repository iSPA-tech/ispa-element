<?php

namespace App;

use App\Models\Course;
use App\Models\Enrolment;
use App\Models\Student;
use App\Support\Desk;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * The rules of the desk. Every write of a course that has people, and every write of an enrolment, goes through here.
 *
 * Each method opens a transaction, locks the course and only then reads it, so the check and the write see the same numbers
 * (see `lock()`).
 *
 * A refusal is a ValidationException: Laravel sends the person back to the page, with the message at the field.
 */
class Registration
{
    /**
     * @param  'confirmed'|'waiting'  $state
     * @param  string  $field  The field of the form that a refusal about this pair of course and student belongs to.
     */
    public function enrol(Course $course, Student $student, string $state, string $field): Enrolment
    {
        return DB::transaction(function () use ($course, $student, $state, $field) {
            $course = $this->lock($course->id);
            if ($course->status !== 'open') {
                $this->refuse($field, "{$course->title} is ".strtolower(Course::STATUSES[$course->status]).'. Only an open course takes enrolments.');
            }

            $enrolment = Enrolment::firstOrNew(['course_id' => $course->id, 'student_id' => $student->id]);
            if ($enrolment->exists && $enrolment->state !== 'cancelled') {
                $this->refuse($field, $enrolment->state === 'confirmed'
                    ? "{$student->name} already has a seat in {$course->title}."
                    : "{$student->name} is already on the waiting list of {$course->title}, number {$enrolment->place()}.");
            }
            if ($state === 'confirmed' && $course->free() === 0) {
                $this->refuse('state', "{$course->title} is full: {$course->capacity} of {$course->capacity} seats are taken. The waiting list is chosen now.");
            }

            $enrolment->queue_number = 1 + (int) $course->enrolments()->max('queue_number');
            $enrolment->note = null;

            return $this->move($enrolment, $state);
        });
    }

    /** Gives a seat to somebody on the waiting list. This also works on a closed course: people still cancel on the first evening. */
    public function confirm(Enrolment $enrolment): Enrolment
    {
        return DB::transaction(function () use ($enrolment) {
            [$enrolment, $course, $name] = $this->read($enrolment);
            if ($enrolment->state !== 'waiting') {
                $this->refuse('enrolment', $enrolment->state === 'confirmed' ? "{$name} already has a seat." : "{$name} is not on the waiting list any more.");
            }
            if ($course->free() === 0) {
                $this->refuse('enrolment', "There is no free seat for {$name}: {$course->capacity} of {$course->capacity} are taken.");
            }

            return $this->move($enrolment, 'confirmed');
        });
    }

    public function cancel(Enrolment $enrolment): Enrolment
    {
        return DB::transaction(function () use ($enrolment) {
            [$enrolment, , $name] = $this->read($enrolment);
            if ($enrolment->state === 'cancelled') {
                $this->refuse('enrolment', "The enrolment of {$name} was cancelled before.");
            }

            return $this->move($enrolment, 'cancelled');
        });
    }

    public function note(Enrolment $enrolment, ?string $note): Enrolment
    {
        return DB::transaction(function () use ($enrolment, $note) {
            [$enrolment] = $this->read($enrolment);
            $enrolment->update(['note' => $note]);

            return $enrolment;
        });
    }

    /** @param  array<string, mixed>  $values  Validated by CourseRequest. */
    public function changeCourse(Course $course, array $values): Course
    {
        return DB::transaction(function () use ($course, $values) {
            $course = $this->lock($course->id);
            $this->refuseFinished($course, 'status');

            $confirmed = $course->confirmed()->count();
            if ($values['capacity'] < $confirmed) {
                $this->refuse('capacity', "{$confirmed} people have a seat. Enter {$confirmed} or more, or cancel a seat first.");
            }
            if ($values['status'] === 'draft' && $course->enrolments()->whereNot('state', 'cancelled')->exists()) {
                $this->refuse('status', 'A course with people on it cannot go back to draft. Close it instead.');
            }
            $course->update($values);

            return $course;
        });
    }

    /**
     * The first statement of the transaction writes the row of the course, without changing anything in it. Whoever comes second
     * waits here until the first one is done, and then reads the new numbers.
     *
     * `lockForUpdate()` is not enough: SQLite ignores it. Two requests could then both read "one seat is free", and the slower
     * one would end with "database is locked" instead of an answer. The option `transaction_mode` of Laravel solves this from
     * PHP 8.4 on only. A write locks on SQLite (the whole database) and on MySQL and PostgreSQL (this row).
     */
    private function lock(int $id): Course
    {
        DB::table('courses')->where('id', $id)->update(['id' => $id]);

        return Course::findOrFail($id);
    }

    /** @return array{Enrolment, Course, string} The enrolment as it is now, its course and the name of the student. */
    private function read(Enrolment $enrolment): array
    {
        $course = $this->lock($enrolment->course_id);
        $this->refuseFinished($course, 'enrolment');
        $enrolment = Enrolment::with('student')->findOrFail($enrolment->id);

        return [$enrolment, $course, $enrolment->student->name];
    }

    private function refuseFinished(Course $course, string $field): void
    {
        if ($course->status === 'finished') {
            $this->refuse($field, "{$course->title} is finished. A finished course cannot be changed.");
        }
    }

    private function move(Enrolment $enrolment, string $state): Enrolment
    {
        $enrolment->fill(['state' => $state])->save();
        $enrolment->events()->create(['state' => $state, 'by' => Desk::person()]);

        return $enrolment;
    }

    private function refuse(string $field, string $message): never
    {
        throw ValidationException::withMessages([$field => $message]);
    }
}
