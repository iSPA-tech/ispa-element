<?php

use App\Http\Controllers\CourseController;
use App\Http\Controllers\DeskController;
use App\Http\Controllers\EnrolmentController;
use App\Http\Controllers\StudentController;
use App\Http\Controllers\TodayController;
use Illuminate\Support\Facades\Route;

// There is no login and no permission check: add both before these routes go online.
Route::get('/', TodayController::class)->name('today');
Route::put('desk', DeskController::class)->name('desk');

Route::resource('courses', CourseController::class)->except('destroy');
Route::get('courses/{course}/sheet', [CourseController::class, 'sheet'])->name('courses.sheet');
Route::get('courses/{course}/students', [EnrolmentController::class, 'search'])->name('courses.students');
Route::post('courses/{course}/enrolments', [EnrolmentController::class, 'storeForCourse'])->name('courses.enrol');

Route::resource('students', StudentController::class)->except('destroy');
Route::post('students/{student}/enrolments', [EnrolmentController::class, 'storeForStudent'])->name('students.enrol');

Route::put('enrolments/{enrolment}/confirm', [EnrolmentController::class, 'confirm'])->name('enrolments.confirm');
Route::put('enrolments/{enrolment}/cancel', [EnrolmentController::class, 'cancel'])->name('enrolments.cancel');
Route::put('enrolments/{enrolment}/note', [EnrolmentController::class, 'note'])->name('enrolments.note');
