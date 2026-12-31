<?php

namespace Tests;

use App\Models\Course;
use App\Models\Enrolment;
use App\Models\Student;
use App\Registration;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

/** Each test starts with an empty database in memory. No built assets are needed. */
abstract class TestCase extends BaseTestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
    }

    /** @param  array<string, mixed>  $changes */
    protected function course(array $changes = []): Course
    {
        return Course::create([...[
            'title' => 'Ceramics', 'teacher' => 'Nuria Campos', 'room' => 'Clay studio', 'capacity' => 2, 'status' => 'open',
            'starts_on' => today()->addWeek(), 'ends_on' => today()->addWeeks(8), 'starts_at' => '18:00', 'ends_at' => '20:00',
        ], ...$changes]);
    }

    protected function student(string $name = 'Lan Nguyễn'): Student
    {
        return Student::create(['name' => $name, 'phone' => '(201) 555-0110', 'language' => 'English']);
    }

    /** Puts somebody new on the course, by the rules. */
    protected function enrolled(Course $course, string $name, string $state = 'confirmed'): Enrolment
    {
        return app(Registration::class)->enrol($course, $this->student($name), $state, 'student_id');
    }

    /** What the edit form of a course posts. @param  array<string, mixed>  $changes */
    protected function courseInput(array $changes = []): array
    {
        return [...[
            'title' => 'Ceramics', 'teacher' => 'Nuria Campos', 'room' => 'Clay studio', 'capacity' => '2', 'status' => 'open',
            'starts_on' => today()->addWeek()->toDateString(), 'ends_on' => today()->addWeeks(8)->toDateString(), 'time' => ['18:00', '20:00'],
        ], ...$changes];
    }
}
