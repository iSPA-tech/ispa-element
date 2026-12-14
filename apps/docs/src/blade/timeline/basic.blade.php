@php
    $events = [
        ['title' => 'Order created', 'time' => '2026-12-14 08:30', 'note' => 'Placed from the storefront'],
        ['title' => 'Payment received', 'time' => '2026-12-14 08:41', 'note' => 'Bank transfer, matched by reference'],
        ['title' => 'Shipped', 'time' => '2026-12-14 15:02', 'note' => 'Handed to the courier'],
    ];
    $steps = [['key' => 'draft', 'status' => 'pass'], ['key' => 'review', 'status' => 'fail'], ['key' => 'publish', 'status' => 'skip'], ['key' => 'archive', 'status' => 'other']];
    $color = fn (string $status) => ['pass' => 'green', 'fail' => 'red', 'skip' => 'gray'][$status] ?? 'blue';
@endphp
<div class="max-w-xl space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="tl-plain">
        <h2 id="tl-plain" class="text-sm font-semibold">Events, in order</h2>
        <x-ispa::timeline mode="left" data-testid="plain">
            @foreach ($events as $event)
                <x-ispa::timeline-item>
                    <div class="font-medium">{{ $event['title'] }}</div>
                    <div class="text-xs text-ink-muted">{{ $event['time'] }}</div>
                    <div class="text-xs text-ink-faint">{{ $event['note'] }}</div>
                </x-ispa::timeline-item>
            @endforeach
        </x-ispa::timeline>
    </section>

    <section class="space-y-2" aria-labelledby="tl-color">
        <h2 id="tl-color" class="text-sm font-semibold">Dots coloured by status</h2>
        <x-ispa::timeline data-testid="colored">
            @foreach ($steps as $step)
                <x-ispa::timeline-item :color="$color($step['status'])">
                    <span class="font-medium">{{ $step['key'] }}</span>
                    <x-ispa::tag :color="$color($step['status'])" class="ml-2">{{ $step['status'] }}</x-ispa::tag>
                </x-ispa::timeline-item>
            @endforeach
            <x-ispa::timeline-item color="#7c3aed">Custom colour</x-ispa::timeline-item>
        </x-ispa::timeline>
    </section>
</div>
