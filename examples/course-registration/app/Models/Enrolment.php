<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** Written only by App\Registration, which keeps the rules. */
class Enrolment extends Model
{
    protected $fillable = ['course_id', 'student_id', 'state', 'queue_number', 'note'];

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class);
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function events(): HasMany
    {
        return $this->hasMany(EnrolmentEvent::class);
    }

    /** 1 is next in line. */
    public function place(): int
    {
        return 1 + self::where('course_id', $this->course_id)->where('state', 'waiting')->where('queue_number', '<', $this->queue_number)->count();
    }
}
