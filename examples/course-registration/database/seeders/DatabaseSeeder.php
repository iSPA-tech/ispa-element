<?php

namespace Database\Seeders;

use App\Models\Course;
use App\Models\Student;
use App\Registration;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Invented courses and people. Every date is counted from today, so there is always a course that starts this week.
 * The enrolments are made by App\Registration, as at the desk, so the example data keeps the rules too.
 */
class DatabaseSeeder extends Seeder
{
    /** Name, parent or guardian, language. */
    private const STUDENTS = [
        ['Lan Nguyễn', 'Nguyễn Thị Mai', 'Vietnamese'], ['Sofía Ramírez', 'Elena Ramírez', 'Spanish'], ['Minh Trần', 'Trần Quốc Bảo', 'Vietnamese'],
        ['Oliver Hughes', null, 'English'], ['Valentina Cruz', null, 'Spanish'], ['Lan Anh Phạm', null, 'Vietnamese'],
        ['Mateo Herrera', 'Lucía Herrera', 'Spanish'], ['Grace Bennett', null, 'English'], ['Tuấn Lê', 'Lê Thị Hoa', 'Vietnamese'],
        ['Isabel Fuentes', null, 'Spanish'], ['Đức Hoàng', null, 'Vietnamese'], ['Amelia Clarke', 'Ruth Clarke', 'English'],
        ['Diego Navarro', null, 'Spanish'], ['Thảo Vũ', 'Vũ Minh Khôi', 'Vietnamese'], ['Henry Walsh', null, 'English'],
        ['Camila Ortiz', 'Raúl Ortiz', 'Spanish'], ['Hương Đặng', null, 'Vietnamese'], ['Noah Fletcher', 'Dana Fletcher', 'English'],
        ['Lucía Peña', null, 'Spanish'], ['Quân Bùi', null, 'Vietnamese'], ['Ella Marsh', 'Tom Marsh', 'English'],
        ['Javier Molina', null, 'Spanish'], ['Ngọc Đỗ', 'Đỗ Văn Hùng', 'Vietnamese'], ['Margaret Doyle', null, 'English'],
        ['Paula Ibáñez', null, 'Spanish'], ['Khánh Hồ', 'Hồ Thị Lệ', 'Vietnamese'], ['Samuel Price', null, 'English'],
        ['Renata Vidal', 'Óscar Vidal', 'Spanish'], ['Linh Dương', null, 'Vietnamese'], ['Freya Collins', null, 'English'],
        ['Andrés Salazar', null, 'Spanish'], ['My Phan', 'Phan Thanh Tùng', 'Vietnamese'], ['Arthur Reid', null, 'English'],
        ['Carla Montero', null, 'Spanish'], ['Bảo Ngô', 'Ngô Thu Trang', 'Vietnamese'], ['Lily Ashworth', 'Karen Ashworth', 'English'],
        ['Tomás Rivas', null, 'Spanish'], ['Yến Lý', null, 'Vietnamese'], ['George Palmer', null, 'English'],
        ['Inés Calderón', 'Marta Calderón', 'Spanish'], ['Phúc Trương', null, 'Vietnamese'], ['Daisy Holt', null, 'English'],
        ['Emilio Duarte', null, 'Spanish'], ['Trâm Đinh', 'Đinh Công Thành', 'Vietnamese'], ['Walter Simmons', null, 'English'],
        ['Noelia Bravo', null, 'Spanish'], ['Long Mai', null, 'Vietnamese'], ['Ivy Turner', 'Paul Turner', 'English'],
    ];

    /** Title, teacher, room, weekday, first day at the earliest (days from today), number of dates, times, seats, status, confirmed, waiting, for whom (everybody when left out). */
    private const COURSES = [
        ['Ceramics for Beginners', 'Nuria Campos', 'Clay studio', 'Tuesday', 0, 10, '18:00', '20:00', 10, 'open', 10, 3],
        ['Vietnamese for Families', 'Trịnh Thu Hà', 'Room 2', 'Saturday', 0, 12, '10:00', '11:30', 14, 'open', 13, 2],
        ['Spanish for Beginners', 'Álvaro Reyes', 'Room 1', 'Monday', 0, 12, '18:30', '20:00', 15, 'open', 11, 0],
        ['English Conversation', 'Helen Moss', 'Room 2', 'Wednesday', 0, 10, '19:00', '20:30', 12, 'open', 11, 0, 'adults'],
        ['Ceramics: Glazing and Firing', 'Nuria Campos', 'Clay studio', 'Thursday', 7, 8, '18:00', '20:00', 8, 'open', 5, 0],
        ['First Chords on the Guitar', 'Rafael Soto', 'Music room', 'Friday', 7, 10, '17:00', '18:00', 6, 'open', 6, 0],
        ['Computer Basics for Seniors', 'Đoàn Gia Huy', 'Computer room', 'Thursday', 14, 6, '10:00', '11:30', 8, 'open', 7, 0, 'adults'],
        ['Cooking from Three Kitchens', 'Bích Tạ', 'Kitchen', 'Saturday', 21, 6, '14:00', '17:00', 10, 'open', 4, 0],
        ['Homework Club, Ages 8 to 11', 'Megan Frost', 'Room 1', 'Monday', -35, 16, '15:30', '17:00', 16, 'open', 9, 0, 'children'],
        ['Drawing and Watercolour', 'Pilar Quintana', 'Room 2', 'Friday', -21, 10, '18:00', '20:00', 12, 'closed', 10, 0],
        ['Sewing Workshop', 'Agnes Boyle', 'Sewing room', 'Wednesday', -14, 8, '17:30', '19:30', 8, 'closed', 7, 1, 'adults'],
        ['First Aid at Home', 'Helen Moss', 'Room 1', 'Saturday', 42, 2, '09:00', '13:00', 16, 'draft', 0, 0],
        ['Vietnamese Calligraphy', 'Trịnh Thu Hà', 'Room 2', 'Sunday', 49, 5, '10:00', '12:00', 9, 'draft', 0, 0],
        ['Ceramics for Beginners', 'Nuria Campos', 'Clay studio', 'Tuesday', -130, 10, '18:00', '20:00', 10, 'finished', 9, 0],
        ['Spanish for Beginners', 'Álvaro Reyes', 'Room 1', 'Monday', -140, 12, '18:30', '20:00', 15, 'finished', 12, 0],
        ['English for Work', 'Helen Moss', 'Room 2', 'Thursday', -190, 10, '19:00', '20:30', 12, 'finished', 8, 0, 'adults'],
    ];

    /** A database that has courses is left as it is, so `composer setup` can run again. */
    public function run(Registration $registration): void
    {
        if (Course::exists()) {
            $this->command?->info('The database already has data: nothing was added.');

            return;
        }

        DB::transaction(function () use ($registration) {
            $students = collect(self::STUDENTS)->map(fn (array $row, int $index) => Student::create([
                'name' => $row[0],
                'contact' => $row[1],
                // 555-0100 to 555-0199 are kept free for invented numbers.
                'phone' => sprintf('(20%d) 555-01%02d', $index % 3 + 1, $index + 10),
                'email' => Str::slug($row[1] ?? $row[0], '.').'@example.org',
                'language' => $row[2],
            ]));

            $desk = config('centre.desk');
            foreach (self::COURSES as $number => $row) {
                [$title, $teacher, $room, $weekday, $days, $times, $from, $to, $seats, $status, $confirmed, $waiting] = $row;
                $for = $row[12] ?? null;
                $first = today()->addDays($days);
                $first = $first->is($weekday) ? $first : $first->next($weekday);
                $course = Course::create([
                    'title' => $title, 'teacher' => $teacher, 'room' => $room, 'capacity' => $seats, 'status' => $status === 'draft' ? 'draft' : 'open',
                    'starts_on' => $first->toDateString(), 'ends_on' => $first->copy()->addWeeks($times - 1)->toDateString(), 'starts_at' => $from, 'ends_at' => $to,
                ]);

                // The first course has Sofía on it and Minh first in line, for the story in the README. The others start somewhere else in the list.
                $people = $number === 0
                    ? $students->except([0, 2, 13, 25])->take($confirmed)->concat([$students[2], $students[13], $students[25]])
                    : $students->skip(($number * 7) % 48)->concat($students)->unique('id')
                        // Whoever has a parent or guardian in the list is a child.
                        ->filter(fn (Student $student) => $for === null || ($student->contact !== null) === ($for === 'children'))
                        ->take($confirmed + $waiting);

                foreach ($people->values() as $index => $student) {
                    // Everybody signed up in the weeks before the first date, and before now.
                    $moment = $first->copy()->min(now())->subDays(20 - $index)->setTime(9 + $index % 9, ($index * 17 + $number * 5) % 60);
                    session(['desk' => $desk[($index + $number) % count($desk)]]);
                    Carbon::withTestNow($moment, fn () => $registration->enrol($course, $student, $index < $confirmed ? 'confirmed' : 'waiting', 'student_id'));
                }

                $course->update(['status' => $status]);
            }

            session()->forget('desk');
        });
    }
}
