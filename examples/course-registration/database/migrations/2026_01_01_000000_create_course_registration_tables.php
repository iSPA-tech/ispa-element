<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('courses', function (Blueprint $table) {
            $table->id();
            $table->string('title', 80);
            $table->string('teacher', 60);
            $table->string('room', 40);
            // A course meets once a week, on the weekday of its first date.
            $table->date('starts_on')->index();
            $table->date('ends_on');
            $table->string('starts_at', 5);
            $table->string('ends_at', 5);
            $table->unsignedSmallInteger('capacity');
            $table->string('status', 10)->index();
            // Plain lower-case text without accents, see App\Support\Searchable.
            $table->string('search', 500);
            $table->timestamps();
        });

        Schema::create('students', function (Blueprint $table) {
            $table->id();
            $table->string('name', 80);
            $table->string('contact', 80)->nullable();
            $table->string('phone', 30);
            $table->string('email', 120)->nullable();
            $table->string('language', 20);
            $table->string('search', 500);
            $table->timestamps();
            $table->unique(['name', 'phone']);
        });

        Schema::create('enrolments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('course_id')->constrained();
            $table->foreignId('student_id')->constrained();
            $table->string('state', 10);
            // The place in the line of the course: whoever joins gets the highest number so far plus one.
            $table->unsignedInteger('queue_number');
            $table->string('note', 120)->nullable();
            $table->timestamps();
            // One row for a student and a course. Enrolling again after a cancellation uses the same row.
            $table->unique(['course_id', 'student_id']);
            $table->index(['course_id', 'state']);
        });

        Schema::create('enrolment_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('enrolment_id')->constrained()->cascadeOnDelete();
            $table->string('state', 10);
            $table->string('by', 60);
            $table->timestamp('created_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('enrolment_events');
        Schema::dropIfExists('enrolments');
        Schema::dropIfExists('students');
        Schema::dropIfExists('courses');
    }
};
