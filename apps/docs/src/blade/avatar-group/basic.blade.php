@php
    $team = [
        ['name' => 'Linh Tran'],
        ['name' => 'Minh Vuong'],
        ['name' => 'An Nguyen'],
        ['name' => 'Bao Le'],
        ['name' => 'Chi Pham'],
        ['name' => 'Dung Hoang'],
    ];
@endphp
<div class="flex max-w-xl flex-col items-start gap-6 p-6">
    <x-ispa::avatar-group :items="$team" label="Assignees" />
    <x-ispa::avatar-group :items="array_slice($team, 0, 3)" label="Reviewers" size="large" />
    <x-ispa::avatar-group :items="$team" :max="2" size="small" label="Watchers" />
</div>
