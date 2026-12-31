<?php

namespace App\Support;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Str;

/**
 * Finds "Nguyễn" when somebody types "nguyen". SQLite compares accents exactly, so each record keeps a plain copy of its texts
 * in the column `search`. Every word of the question has to be in it, in any order.
 */
trait Searchable
{
    /** @return list<string|null> The texts that the record is found by. */
    abstract protected function searchTexts(): array;

    protected static function bootSearchable(): void
    {
        static::saving(fn (self $model) => $model->search = implode(' ', array_filter(array_map(self::plain(...), $model->searchTexts()))));
    }

    public function scopeMatching(Builder $query, string $question): void
    {
        $words = array_filter(explode(' ', str_replace('%', '', self::plain($question))));
        if ($words === [] && trim($question) !== '') {
            // Something was typed that no record can hold, such as "%" or letters of another script.
            $query->whereRaw('1 = 0');
        }
        foreach ($words as $word) {
            $query->whereLike('search', "%{$word}%");
        }
    }

    private static function plain(?string $text): string
    {
        return Str::squish(Str::lower(Str::ascii((string) $text)));
    }
}
