<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Symfony\Component\Process\PhpExecutableFinder;
use Symfony\Component\Process\Process;

/**
 * Requests at the same time: real processes and a database file, because a database in memory belongs to one process.
 *
 * What this proves: with SQLite, the last seat is given once, and the others get an answer and not a broken page.
 * What it cannot prove: that the lock on the row of the course does its work on MySQL or PostgreSQL. SQLite has no lock on a
 * row; it lets one writer at a time into the whole database.
 */
class RaceTest extends TestCase
{
    private string $file;

    protected function setUp(): void
    {
        parent::setUp();
        $this->file = tempnam(sys_get_temp_dir(), 'race');
        config(['database.connections.sqlite.database' => $this->file]);
        DB::purge('sqlite');
        Artisan::call('migrate', ['--force' => true]);
    }

    protected function tearDown(): void
    {
        DB::purge('sqlite');
        @unlink($this->file);
        parent::tearDown();
    }

    public function test_the_last_seat_is_given_once(): void
    {
        $course = $this->course(1);
        $answers = $this->together(array_map(fn (int $number) => [$course, $this->student($number)], range(1, 6)));
        $this->assertSame(['confirmed' => 1, 'refused: state' => 5], $answers);
        $this->assertSame(1, DB::table('enrolments')->count());
    }

    public function test_the_same_student_is_enrolled_once(): void
    {
        $course = $this->course(9);
        $answers = $this->together(array_fill(0, 6, [$course, $this->student(1)]));
        $this->assertSame(['confirmed' => 1, 'refused: student_id' => 5], $answers);
        $this->assertSame(1, DB::table('enrolments')->count());
    }

    /**
     * @param  list<array{int, int}>  $requests  Course and student.
     * @return array<string, int> How often each answer came.
     */
    private function together(array $requests): array
    {
        $moment = microtime(true) + 3;
        $processes = array_map(function (array $request) use ($moment) {
            $process = new Process([(new PhpExecutableFinder)->find(), base_path('tests/enrol-at-once.php'), ...array_map(strval(...), $request), (string) $moment],
                env: ['APP_ENV' => 'testing', 'DB_CONNECTION' => 'sqlite', 'DB_DATABASE' => $this->file, 'DB_URL' => '']);
            $process->start();

            return $process;
        }, $requests);
        $answers = array_map(function (Process $process) {
            $process->wait();

            return trim($process->getOutput().$process->getErrorOutput());
        }, $processes);
        $counts = array_count_values($answers);
        ksort($counts);

        return $counts;
    }

    private function course(int $seats): int
    {
        return DB::table('courses')->insertGetId([
            'title' => 'Ceramics', 'teacher' => 'Nuria Campos', 'room' => 'Clay studio', 'starts_on' => '2027-01-05', 'ends_on' => '2027-03-09',
            'starts_at' => '18:00', 'ends_at' => '20:00', 'capacity' => $seats, 'status' => 'open', 'search' => 'ceramics',
        ]);
    }

    private function student(int $number): int
    {
        return DB::table('students')->insertGetId(['name' => "Student {$number}", 'phone' => '1', 'language' => 'English', 'search' => 'student']);
    }
}
