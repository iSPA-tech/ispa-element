@php
    $storage = [
        ['label' => 'Photos', 'value' => 18],
        ['label' => 'Documents', 'value' => 9, 'color' => 'info'],
        ['label' => 'Backups', 'value' => 6, 'color' => 'neutral'],
    ];
    $nearly = [
        ['label' => 'Photos', 'value' => 31],
        ['label' => 'Documents', 'value' => 9],
    ];
    $full = [
        ['label' => 'Photos', 'value' => 38],
        ['label' => 'Documents', 'value' => 15],
    ];
    $emails = [['label' => 'Sent', 'value' => 12480]];
@endphp
<div class="grid max-w-xl gap-8 p-6">
    <x-ispa::usage-meter :segments="$storage" :max="50" unit="GB" label="Storage" locale="en" data-testid="normal" />
    <x-ispa::usage-meter :segments="$nearly" :max="50" unit="GB" label="Storage" locale="en" data-testid="warning" />
    <x-ispa::usage-meter :segments="$full" :max="50" unit="GB" label="Storage" locale="en" data-testid="danger" />
    <x-ispa::usage-meter :segments="$emails" :max="20000" label="Emails this month" locale="en" :warn-at="0.5" data-testid="emails" />
</div>
