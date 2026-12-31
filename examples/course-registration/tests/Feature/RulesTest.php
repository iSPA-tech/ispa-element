<?php

namespace Tests\Feature;

use App\Models\Enrolment;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/** The rules, asked for over HTTP as the pages do. RaceTest has the requests that come at the same time. */
class RulesTest extends TestCase
{
    public function test_it_gives_a_seat_and_writes_who_and_when(): void
    {
        $course = $this->course();
        $lan = $this->student();
        $this->put('/desk', ['desk' => 'Joan Whitfield']);
        $this->post("/courses/{$course->id}/enrolments", ['student_id' => $lan->id, 'state' => 'confirmed'])
            ->assertSessionHas('status', 'Lan Nguyễn has a seat in Ceramics.');
        $this->assertDatabaseHas('enrolments', ['course_id' => $course->id, 'student_id' => $lan->id, 'state' => 'confirmed']);
        $this->assertDatabaseHas('enrolment_events', ['state' => 'confirmed', 'by' => 'Joan Whitfield', 'created_at' => now()]);
    }

    public function test_nobody_is_enrolled_twice(): void
    {
        $course = $this->course();
        $lan = $this->student();
        $input = ['student_id' => $lan->id, 'state' => 'confirmed'];
        $this->post("/courses/{$course->id}/enrolments", $input);
        $this->post("/courses/{$course->id}/enrolments", $input)
            ->assertSessionHasErrors(['student_id' => 'Lan Nguyễn already has a seat in Ceramics.']);
        // From the page of the student the same refusal stands at the field of the course.
        $this->post("/students/{$lan->id}/enrolments", ['course_id' => $course->id, 'state' => 'waiting'])
            ->assertSessionHasErrors(['course_id' => 'Lan Nguyễn already has a seat in Ceramics.']);
        $this->assertDatabaseCount('enrolments', 1);
        $this->assertDatabaseCount('enrolment_events', 1);
    }

    public function test_a_full_course_takes_people_on_the_waiting_list_only(): void
    {
        $course = $this->course(['capacity' => 1]);
        $this->enrolled($course, 'Sofía Ramírez');
        $lan = $this->student();
        $this->post("/courses/{$course->id}/enrolments", ['student_id' => $lan->id, 'state' => 'confirmed'])->assertSessionHasErrors('state');
        // The form comes back with the waiting list chosen.
        $this->assertSame('waiting', session()->getOldInput('state'));
        $this->assertDatabaseCount('enrolments', 1);
        $this->post("/courses/{$course->id}/enrolments", ['student_id' => $lan->id, 'state' => 'waiting'])
            ->assertSessionHas('status', 'Lan Nguyễn is number 1 on the waiting list of Ceramics.');
    }

    public function test_nobody_moves_up_to_a_seat_that_is_taken(): void
    {
        $course = $this->course(['capacity' => 1]);
        $sofia = $this->enrolled($course, 'Sofía Ramírez');
        $minh = $this->enrolled($course, 'Minh Trần', 'waiting');
        $this->put("/enrolments/{$minh->id}/confirm")->assertSessionHasErrors('enrolment');
        $this->assertSame('waiting', $minh->refresh()->state);

        $this->put("/enrolments/{$sofia->id}/cancel")->assertSessionHasNoErrors();
        $this->put("/enrolments/{$minh->id}/confirm")->assertSessionHasNoErrors();
        $this->assertSame('confirmed', $minh->refresh()->state);
        $this->assertSame(1, $course->confirmed()->count());
    }

    public function test_the_number_of_seats_stays_at_or_above_the_people_who_have_one(): void
    {
        $course = $this->course(['capacity' => 3]);
        $this->enrolled($course, 'Sofía Ramírez');
        $this->enrolled($course, 'Minh Trần');
        $this->put("/courses/{$course->id}", $this->courseInput(['capacity' => '1', 'title' => 'Other']))
            ->assertSessionHasErrors(['capacity' => '2 people have a seat. Enter 2 or more, or cancel a seat first.']);
        $this->assertSame([3, 'Ceramics'], [$course->refresh()->capacity, $course->title]);
        $this->put("/courses/{$course->id}", $this->courseInput(['capacity' => '2']))->assertSessionHasNoErrors();
        $this->assertSame(2, $course->refresh()->capacity);
    }

    #[DataProvider('notOpen')]
    public function test_only_an_open_course_takes_enrolments(string $status): void
    {
        $course = $this->course(['status' => $status]);
        foreach (['confirmed', 'waiting'] as $state) {
            $this->post("/courses/{$course->id}/enrolments", ['student_id' => $this->student($state)->id, 'state' => $state])->assertSessionHasErrors('student_id');
        }
        $this->assertDatabaseCount('enrolments', 0);
    }

    /** @return list<array{string}> */
    public static function notOpen(): array
    {
        return [['draft'], ['closed'], ['finished']];
    }

    public function test_on_a_closed_course_a_seat_can_still_be_cancelled_and_passed_on(): void
    {
        $course = $this->course(['capacity' => 1]);
        $sofia = $this->enrolled($course, 'Sofía Ramírez');
        $minh = $this->enrolled($course, 'Minh Trần', 'waiting');
        $course->update(['status' => 'closed']);
        $this->put("/enrolments/{$sofia->id}/cancel")->assertSessionHasNoErrors();
        $this->put("/enrolments/{$minh->id}/confirm")->assertSessionHasNoErrors();
        $this->assertSame('confirmed', $minh->refresh()->state);
    }

    public function test_a_cancelled_student_can_be_enrolled_again_at_the_end_of_the_line(): void
    {
        $course = $this->course(['capacity' => 1]);
        $this->enrolled($course, 'Sofía Ramírez');
        $minh = $this->enrolled($course, 'Minh Trần', 'waiting');
        $thao = $this->enrolled($course, 'Thảo Vũ', 'waiting');
        $this->put("/enrolments/{$minh->id}/cancel");
        $this->put("/enrolments/{$minh->id}/cancel")->assertSessionHasErrors(['enrolment' => 'The enrolment of Minh Trần was cancelled before.']);
        $this->put("/enrolments/{$minh->id}/confirm")->assertSessionHasErrors(['enrolment' => 'Minh Trần is not on the waiting list any more.']);

        $this->post("/courses/{$course->id}/enrolments", ['student_id' => $minh->student_id, 'state' => 'waiting'])
            ->assertSessionHas('status', 'Minh Trần is number 2 on the waiting list of Ceramics.');
        $this->assertSame([$thao->id, $minh->id], $course->waiting()->pluck('id')->all());
        $this->assertSame(['waiting', 'cancelled', 'waiting'], $minh->events()->pluck('state')->all());
    }

    public function test_a_finished_course_is_read_only(): void
    {
        $course = $this->course();
        $sofia = $this->enrolled($course, 'Sofía Ramírez');
        $minh = $this->enrolled($course, 'Minh Trần', 'waiting');
        $course->update(['status' => 'finished']);

        $this->put("/enrolments/{$sofia->id}/cancel")->assertSessionHasErrors('enrolment');
        $this->put("/enrolments/{$minh->id}/confirm")->assertSessionHasErrors('enrolment');
        $this->put("/enrolments/{$minh->id}/note", ['note' => 'Called'])->assertSessionHasErrors('enrolment');
        $this->put("/courses/{$course->id}", $this->courseInput(['status' => 'open']))->assertSessionHasErrors('status');
        $this->get("/courses/{$course->id}/edit")->assertRedirect("/courses/{$course->id}");

        $this->assertSame(['confirmed', 'waiting'], Enrolment::orderBy('id')->pluck('state')->all());
        $this->assertSame('finished', $course->refresh()->status);
        $this->get("/courses/{$course->id}")->assertOk()->assertSee('cannot be changed')->assertDontSee('Enrol a student')->assertDontSee('Give the seat');
    }

    public function test_a_course_with_people_does_not_go_back_to_draft(): void
    {
        $course = $this->course();
        $sofia = $this->enrolled($course, 'Sofía Ramírez');
        $this->put("/courses/{$course->id}", $this->courseInput(['status' => 'draft']))->assertSessionHasErrors('status');
        $this->put("/enrolments/{$sofia->id}/cancel");
        $this->put("/courses/{$course->id}", $this->courseInput(['status' => 'draft']))->assertSessionHasNoErrors();
    }

    /** @param  array<string, mixed>  $changes */
    #[DataProvider('wrongCourses')]
    public function test_a_course_with_wrong_values_is_refused_at_the_field(array $changes, string $field, string $message): void
    {
        $this->post('/courses', $this->courseInput($changes))->assertSessionHasErrors([$field => $message]);
        $this->assertDatabaseCount('courses', 0);
    }

    /** @return array<string, array{array<string, mixed>, string, string}> */
    public static function wrongCourses(): array
    {
        return [
            'last date before the first' => [['starts_on' => '2027-03-02', 'ends_on' => '2027-03-01'], 'ends_on', 'The last date is before the first date.'],
            'a day that does not exist' => [['starts_on' => '31/02/2027'], 'starts_on', 'Enter the first date.'],
            'no date' => [['ends_on' => ''], 'ends_on', 'Enter the last date.'],
            'end before start' => [['time' => ['20:00', '18:00']], 'time.1', 'The end is not after the start.'],
            'half a time' => [['time' => ['20:00', '']], 'time.1', 'Enter the start and the end.'],
            'no time' => [['time' => 'x'], 'time', 'Enter the start and the end.'],
            'no seat' => [['capacity' => '0'], 'capacity', 'Enter a number of seats from 1 to 60.'],
            'seats as text' => [['capacity' => 'ten'], 'capacity', 'Enter a number of seats from 1 to 60.'],
            'unknown room' => [['room' => 'Roof'], 'room', 'Choose a room.'],
            'finished from the start' => [['status' => 'finished'], 'status', 'Choose a status.'],
        ];
    }

    public function test_a_course_on_one_day_is_right_and_the_text_of_the_date_picker_is_read(): void
    {
        $this->post('/courses', $this->courseInput(['starts_on' => '06/03/2027', 'ends_on' => '06/03/2027']))->assertSessionHasNoErrors();
        $this->assertDatabaseHas('courses', ['starts_on' => '2027-03-06', 'ends_on' => '2027-03-06', 'ends_at' => '20:00']);
    }

    public function test_one_refused_note_marks_only_its_own_form(): void
    {
        $course = $this->course(['capacity' => 1]);
        $this->enrolled($course, 'Sofía Ramírez');
        $minh = $this->enrolled($course, 'Minh Trần', 'waiting');
        $this->enrolled($course, 'Thảo Vũ', 'waiting');
        $long = str_repeat('No answer. ', 12);
        $page = $this->from("/courses/{$course->id}")->followingRedirects()
            ->put("/enrolments/{$minh->id}/note", ['note' => $long, '_ispa_form' => "note-{$minh->id}"])->assertOk()->getContent();
        $this->assertSame(1, substr_count($page, 'Keep the note under 120 characters.'));
        $this->assertSame(1, substr_count($page, trim($long)));
        $this->put("/enrolments/{$minh->id}/note", ['note' => 'Can start in the second week'])->assertSessionHasNoErrors();
        $this->assertSame('Can start in the second week', $minh->refresh()->note);
    }

    public function test_a_student_has_a_name_and_a_number_and_is_in_the_list_once(): void
    {
        $lan = $this->student();
        $this->post('/students', ['name' => 'Lan Nguyễn', 'phone' => $lan->phone, 'language' => 'English'])->assertSessionHasErrors('name');
        $this->post('/students', ['name' => '', 'phone' => 'none', 'email' => 'x', 'language' => 'Klingon'])->assertSessionHasErrors(['name', 'phone', 'email', 'language']);
        // Brothers and sisters share a telephone and an email address.
        $this->post('/students', ['name' => 'Nam Nguyễn', 'phone' => $lan->phone, 'language' => 'English'])->assertSessionHasNoErrors();
        $this->put("/students/{$lan->id}", ['name' => 'Lan Nguyễn', 'phone' => $lan->phone, 'contact' => 'Nguyễn Thị Mai', 'language' => 'Vietnamese'])->assertSessionHasNoErrors();
        $this->assertSame('Nguyễn Thị Mai', $lan->refresh()->contact);
    }
}
