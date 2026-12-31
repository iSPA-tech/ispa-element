<?php

namespace App\Support;

use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;

/** A term is four months long and follows from the first date of a course, so nobody has to type it. */
final readonly class Term
{
    private function __construct(public int $year, public int $third) {}

    public static function of(CarbonInterface $date): self
    {
        return new self($date->year, intdiv($date->month - 1, 4));
    }

    /** Reads `2027-1` from the address. Anything else is no term. */
    public static function fromKey(mixed $key): ?self
    {
        return is_string($key) && preg_match('/^(20\d\d)-([1-3])$/', $key, $part) ? new self((int) $part[1], (int) $part[2] - 1) : null;
    }

    public function key(): string
    {
        return $this->year.'-'.($this->third + 1);
    }

    public function label(): string
    {
        return ['Spring', 'Summer', 'Autumn'][$this->third].' '.$this->year;
    }

    /** @return array{string, string} The first and the last day. */
    public function days(): array
    {
        $first = CarbonImmutable::create($this->year, $this->third * 4 + 1);

        return [$first->toDateString(), $first->addMonths(3)->endOfMonth()->toDateString()];
    }
}
