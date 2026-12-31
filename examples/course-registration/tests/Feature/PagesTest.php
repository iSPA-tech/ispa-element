<?php

namespace Tests\Feature;

use App\Models\Course;
use App\Models\Student;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Schema;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class PagesTest extends TestCase
{
    /** @return list<string> */
    private function titles(string $address): array
    {
        return $this->get($address)->assertOk()->viewData('courses')->pluck('title')->all();
    }

    #[TestWith(['2027-01-01 00:30'])]
    #[TestWith(['2027-02-28 12:00'])]
    #[TestWith(['2028-02-29 23:30'])]
    public function test_the_example_data_keeps_the_rules_and_fills_today_on_any_day(string $now): void
    {
        $this->travelTo($now);
        $this->seed(DatabaseSeeder::class);
        $page = $this->get('/')->assertOk();
        $this->assertSame(['Sewing Workshop', 'Vietnamese for Families'], $page->viewData('seatsToGive')->pluck('title')->sort()->values()->all());
        $this->assertCount(4, $page->viewData('startingSoon'));
        $this->assertCount(2, $page->viewData('almostFull'));
        foreach (Course::withSeats()->get() as $course) {
            $this->assertLessThanOrEqual($course->capacity, $course->confirmed_count);
        }
        // Seeding again leaves the data as it is.
        $this->seed(DatabaseSeeder::class);
        $this->assertDatabaseCount('courses', 16);
    }

    public function test_today_says_so_when_there_is_nothing_to_do(): void
    {
        $this->get('/')->assertOk()->assertSee('there is nobody to call')->assertSee('No course starts in the next seven days.')->assertSee('No open course is down to its last two seats.');
    }

    public function test_courses_are_found_by_words_in_any_order_and_without_accents(): void
    {
        $tuesday = today()->next('Tuesday');
        $this->course(['title' => 'Ceramics', 'starts_on' => $tuesday, 'ends_on' => $tuesday->copy()->addWeeks(3)]);
        $this->course(['title' => 'Spanish', 'teacher' => 'Álvaro Reyes', 'room' => 'Room 1', 'starts_on' => $tuesday->copy()->addDay(), 'ends_on' => $tuesday->copy()->addWeeks(4)]);
        $this->assertSame(['Ceramics'], $this->titles('/courses?q=tuesday+CERAM'));
        $this->assertSame(['Spanish'], $this->titles('/courses?q=alvaro'));
        $this->assertSame([], $this->titles('/courses?q=ceramics+wednesday'));
        $this->assertSame([], $this->titles('/courses?q=%25'));
        $this->get('/courses?q=zzz')->assertSee('No course fits');
    }

    public function test_the_filters_narrow_the_courses_and_the_page_links_keep_them(): void
    {
        $this->course(['title' => 'In spring', 'starts_on' => '2027-04-30', 'ends_on' => '2027-06-30']);
        $this->course(['title' => 'In summer', 'starts_on' => '2027-05-01', 'ends_on' => '2027-06-30', 'status' => 'closed']);
        $this->assertSame(['In spring'], $this->titles('/courses?term=2027-1'));
        $this->assertSame(['In summer'], $this->titles('/courses?term=2027-2'));
        $this->assertSame(['In summer'], $this->titles('/courses?status=closed'));
        $this->assertSame([], $this->titles('/courses?status=closed&term=2027-1'));
        // Nonsense in the address shows the list.
        $this->assertCount(2, $this->titles('/courses?q[]=1&status[]=x&term=2027-9&page=abc'));

        foreach (range(1, 10) as $number) {
            $this->course(['title' => "Course {$number}"]);
        }
        $this->get('/courses?status=open')->assertSee('status=open&amp;page=2', false);
        $this->get('/courses?status=open&page=9')->assertRedirect('/courses?status=open&page=2');
    }

    public function test_the_student_search_knows_accents_parents_telephones_and_who_is_on_the_course(): void
    {
        $course = $this->course();
        $this->enrolled($course, 'Lan Nguyễn');
        Student::create(['name' => 'Đức Hoàng', 'contact' => 'Hoàng Ánh', 'phone' => '(203) 555-0144', 'language' => 'Vietnamese']);
        $search = fn (string $text) => collect($this->get("/courses/{$course->id}/students?q=".urlencode($text))->assertOk()->json('data'));
        $lan = $search('nguyen')->sole();
        $this->assertSame('Lan Nguyễn', $lan['label']);
        $this->assertStringContainsString('Has a seat already', $lan['description']);
        $this->assertTrue($lan['disabled']);
        $duc = $search('duc hoang')->sole();
        $this->assertSame('Đức Hoàng', $duc['label']);
        $this->assertFalse($duc['disabled'] ?? false);
        $this->assertSame(['Đức Hoàng'], $search('anh')->pluck('label')->all());
        $this->assertSame(['Đức Hoàng'], $search('2035550144')->pluck('label')->all());
        $this->assertSame([], $search('<b>zz')->all());
    }

    public function test_a_new_caller_is_added_from_the_dialog_and_comes_back_to_the_course(): void
    {
        $course = $this->course();
        $this->get("/students/create?course={$course->id}&name=Nam")->assertOk()->assertSee('value="Nam"', false)->assertSee('choose the place in Ceramics');
        $this->get('/students/create?name=555-0199')->assertOk()->assertSee('value="555-0199"', false);
        $this->followingRedirects()->post('/students', ['name' => 'Nam Nguyễn', 'phone' => '1', 'language' => 'English', 'course' => (string) $course->id])
            ->assertOk()->assertSee('Enrol a student')->assertViewHas('chosen', fn (Student $student) => $student->name === 'Nam Nguyễn');
        // Once: a reload does not open the dialog again.
        $this->get("/courses/{$course->id}")->assertViewHas('chosen', null);
    }

    public function test_the_page_of_a_student_has_the_present_and_the_past(): void
    {
        $lan = $this->enrolled($this->course(['title' => 'Old one', 'starts_on' => '2026-02-03', 'ends_on' => '2026-04-07']), 'Lan Nguyễn')->student;
        Course::query()->update(['status' => 'finished']);
        $full = $this->course(['title' => 'New one', 'capacity' => 1]);
        $this->enrolled($full, 'Sofía Ramírez');
        $this->post("/students/{$lan->id}/enrolments", ['course_id' => $full->id, 'state' => 'waiting'])->assertSessionHasNoErrors();
        $this->get("/students/{$lan->id}")->assertOk()->assertSee('Waiting, number 1')->assertSee('Spring 2026, took part');
        $this->get('/students?q=lan')->assertOk()->assertSee('New one')->assertDontSee('Old one');
    }

    public function test_only_a_course_that_goes_on_says_how_many_seats_are_free(): void
    {
        foreach (['open' => '2 free', 'closed' => '2 free', 'finished' => 'Over', 'draft' => 'Not open yet'] as $status => $word) {
            $this->course(['status' => $status]);
            $page = $this->get("/courses?status={$status}")->assertSee($word);
            in_array($status, ['open', 'closed'], true) ?: $page->assertDontSee('2 free');
        }
    }

    public function test_the_list_for_the_teacher_has_the_people_with_a_seat_only(): void
    {
        $course = $this->course(['capacity' => 1]);
        $this->enrolled($course, 'Sofía Ramírez');
        $this->enrolled($course, 'Minh Trần', 'waiting');
        $this->get("/courses/{$course->id}/sheet")->assertOk()->assertSee('Sofía Ramírez')->assertDontSee('Minh Trần')->assertSee('1 of 1 seats');
    }

    public function test_a_database_that_fails_says_so_and_gives_the_reason_only_with_debug(): void
    {
        $course = $this->course();
        Schema::drop('enrolment_events');
        config(['app.debug' => true]);
        $this->get("/courses/{$course->id}")->assertStatus(503)->assertSee('The page did not load')->assertSee('no such table');
        config(['app.debug' => false]);
        $lan = $this->student();
        $this->post("/courses/{$course->id}/enrolments", ['student_id' => $lan->id, 'state' => 'confirmed'])
            ->assertStatus(503)->assertSee('nothing was changed')->assertDontSee('no such table');
        // The enrolment and its history are written together or not at all.
        $this->assertDatabaseCount('enrolments', 0);
    }

    public function test_the_error_pages_have_the_look_of_the_app(): void
    {
        config(['app.debug' => false]);
        Route::get('/broken', fn () => throw new \RuntimeException('secret detail'));
        Route::get('/old', fn () => abort(419));
        $this->get('/courses/999')->assertNotFound()->assertSee('Page not found')->assertSee('Main');
        $this->get('/nowhere')->assertNotFound()->assertSee('Page not found');
        $this->get('/old')->assertStatus(419)->assertSee('This page is too old');
        $this->get('/broken')->assertStatus(500)->assertSee('Something went wrong')->assertDontSee('secret detail');
    }
}
