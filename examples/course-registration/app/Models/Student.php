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

    public function telephone(): string
    {
        return 'tel:'.preg_replace('/[^\d+]+/', '', $this->phone);
    }
}
