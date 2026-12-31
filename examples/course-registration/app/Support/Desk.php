<?php

namespace App\Support;

/** The person at the desk, for the history. It is a name that somebody chose, not a proof: the example has no login. */
final class Desk
{
    public static function person(): string
    {
        $name = session('desk');

        return in_array($name, config('centre.desk'), true) ? $name : config('centre.desk')[0];
    }
}
