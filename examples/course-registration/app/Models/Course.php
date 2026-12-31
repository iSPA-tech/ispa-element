<?php

namespace App\Models;

use App\Support\Searchable;
use App\Support\Term;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Course extends Model
{
    use Searchable;

    public const PAGE_SIZE = 10;

    public const STATUSES = [
        'draft' => 'Draft',
        'open' => 'Open',
        'closed' => 'Closed',
        'finished' => 'Finished',
    ];

    protected $fillable = ['title', 'teacher', 'room', 'starts_on', 'ends_on', 'starts_at', 'ends_at', 'capacity', 'status'];

    protected $casts = ['starts_on' => 'immutable_date:Y-m-d', 'ends_on' => 'immutable_date:Y-m-d', 'capacity' => 'integer'];

    public function enrolments(): HasMany
    {
        return $this->hasMany(Enrolment::class);
    }

    public function confirmed(): HasMany
    {
        return $this->enrolments()->where('state', 'confirmed');
    }

    /** The waiting list, first in line first. */
    public function waiting(): HasMany
    {
        return $this->enrolments()->where('state', 'waiting')->orderBy('queue_number');
    }

    protected function searchTexts(): array
    {
        return [$this->title, $this->teacher, $this->room, $this->days(), $this->starts_at];
    }

    public function scopeWithSeats(Builder $query): void
    {
        $query->withCount(['confirmed', 'waiting']);
    }

    /** Courses that still go on and take or keep people. */
    public function scopeCurrent(Builder $query): void
    {
        $query->whereIn('status', ['open', 'closed'])->whereDate('ends_on', '>=', today());
    }

    /** Whose first date is in these days, both included. */
    public function scopeStartingFrom(Builder $query, string $first, string $last): void
    {
        $query->whereDate('starts_on', '>=', $first)->whereDate('starts_on', '<=', $last);
    }

    /** A seat is free and somebody waits for it. */
    public function scopeWithSeatToGive(Builder $query): void
    {
        $query->current()->whereHas('waiting')
            ->whereRaw('capacity > (select count(*) from enrolments where enrolments.course_id = courses.id and enrolments.state = ?)', ['confirmed']);
    }

    /** Needs `withSeats()`, or asks the database. */
    public function free(): int
    {
        return max(0, $this->capacity - ($this->confirmed_count ?? $this->confirmed()->count()));
    }

    public function days(): string
    {
        return $this->starts_on->format('l').'s';
    }

    public function when(): string
    {
        return "{$this->days()}, {$this->starts_at}–{$this->ends_at}";
    }

    public function term(): Term
    {
        return Term::of($this->starts_on);
    }

    /** @return list<\Carbon\CarbonImmutable> Every date of the course. */
    public function dates(): array
    {
        for ($date = $this->starts_on, $dates = []; $date <= $this->ends_on; $date = $date->addWeek()) {
            $dates[] = $date;
        }

        return $dates;
    }
}
