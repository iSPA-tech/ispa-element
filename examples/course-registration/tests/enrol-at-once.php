<?php

/*
 * One request of RaceTest, in a process of its own: php tests/enrol-at-once.php <course> <student> <moment>
 * It waits for the moment, so that all of them ask together, and prints the answer.
 */

use App\Models\Course;
use App\Models\Student;
use App\Registration;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Validation\ValidationException;

require __DIR__.'/../vendor/autoload.php';
$app = require __DIR__.'/../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

[, $course, $student, $moment] = $argv;
$course = Course::findOrFail($course);
$student = Student::findOrFail($student);
usleep((int) max(0, ((float) $moment - microtime(true)) * 1_000_000));

try {
    echo app(Registration::class)->enrol($course, $student, 'confirmed', 'student_id')->state;
} catch (ValidationException $refusal) {
    echo 'refused: '.implode(' ', $refusal->validator->errors()->keys());
}
