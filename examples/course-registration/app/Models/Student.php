<?php

namespace App\Models;

use App\Support\Searchable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Student extends Model
{
    use Searchable;

    public const PAGE_SIZE = 12;

    protected $fillable = ['name', 'contact', 'phone', 'email', 'language'];

    public function enrolments(): HasMany
    {
        return $this->hasMany(Enrolment::class);
    }

    protected function searchTexts(): array
    {
        // The digits alone as well: a number is typed with and without its spaces and dashes.
        return [$this->name, $this->contact, $this->phone, preg_replace('/\D+/', '', $this->phone), $this->email];
    }

    /** For a select. A student who is on the course already cannot be chosen. */
    public function option(?string $state = null): array
    {
        $taken = ['confirmed' => 'Has a seat already', 'waiting' => 'On the waiting list already'][$state] ?? null;

        return [
            'value' => $this->id,
            'label' => $this->name,
            'description' => implode(', ', array_filter([$this->contact, $this->phone])).($taken ? ". {$taken}" : ''),
            'disabled' => $taken !== null,
        ];
    }

    public function telephone(): string
    {
        return 'tel:'.preg_replace('/[^\d+]+/', '', $this->phone);
    }
}
