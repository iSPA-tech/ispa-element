<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** One line of the history: which state an enrolment got, who did it and when. */
class EnrolmentEvent extends Model
{
    public const UPDATED_AT = null;

    protected $fillable = ['state', 'by'];

    public function enrolment(): BelongsTo
    {
        return $this->belongsTo(Enrolment::class);
    }
}
