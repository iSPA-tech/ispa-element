<?php

namespace App\Http\Requests;

use App\Models\Course;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** What can be said about the fields alone. What depends on the enrolments is checked in App\Registration, inside the transaction. */
class CourseRequest extends FormRequest
{
    /** Everyone may: this example has no login. */
    public function authorize(): bool
    {
        return true;
    }

    /** Without JavaScript the date picker posts the text that it shows (31/12/2026), with it the date as 2026-12-31. */
    protected function prepareForValidation(): void
    {
        foreach (['starts_on', 'ends_on'] as $field) {
            if (is_string($this->$field) && preg_match('#^(\d\d)/(\d\d)/(\d{4})$#', $this->$field, $part)) {
                $this->merge([$field => "{$part[3]}-{$part[2]}-{$part[1]}"]);
            }
        }
    }

    public function rules(): array
    {
        // A new course starts as a draft or open.
        $statuses = $this->route('course') ? array_keys(Course::STATUSES) : ['draft', 'open'];

        return [
            'title' => ['required', 'string', 'max:80'],
            'teacher' => ['required', 'string', 'max:60'],
            'room' => ['required', Rule::in(config('centre.rooms'))],
            'starts_on' => ['bail', 'required', 'date_format:Y-m-d'],
            'ends_on' => ['bail', 'required', 'date_format:Y-m-d', 'after_or_equal:starts_on'],
            'time' => ['bail', 'required', 'array', 'size:2'],
            'time.0' => ['bail', 'required', 'date_format:H:i'],
            'time.1' => ['bail', 'required', 'date_format:H:i', 'after:time.0'],
            'capacity' => ['bail', 'required', 'integer', 'between:1,60'],
            'status' => ['required', Rule::in($statuses)],
        ];
    }

    public function messages(): array
    {
        return [
            'title.required' => 'Enter a title.',
            'teacher.required' => 'Enter the name of the teacher.',
            'room.*' => 'Choose a room.',
            'starts_on.*' => 'Enter the first date.',
            'ends_on.after_or_equal' => 'The last date is before the first date.',
            'ends_on.*' => 'Enter the last date.',
            'time.1.after' => 'The end is not after the start.',
            'time.*' => 'Enter the start and the end.',
            'time.*.*' => 'Enter the start and the end.',
            'capacity.*' => 'Enter a number of seats from 1 to 60.',
            'status.*' => 'Choose a status.',
        ];
    }

    /** @return array<string, mixed> The columns of a course. */
    public function values(): array
    {
        $values = $this->safe()->except('time');
        [$values['starts_at'], $values['ends_at']] = array_values($this->validated('time'));
        $values['capacity'] = (int) $values['capacity'];

        return $values;
    }
}
