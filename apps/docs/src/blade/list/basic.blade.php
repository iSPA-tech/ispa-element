@php
    $answers = [
        ['question' => 'What is the first sacrament?', 'type' => 'single choice', 'answer' => 'Baptism', 'score' => 2],
        ['question' => 'Name the four Gospels', 'type' => 'text', 'answer' => 'Matthew, Mark, Luke, John', 'score' => null],
        ['question' => 'How many commandments are there?', 'type' => 'number', 'answer' => '12', 'score' => 0],
    ];
    $people = [['name' => 'Minh', 'note' => 'Editor'], ['name' => 'Lan', 'note' => 'Reviewer']];
@endphp
<div class="max-w-xl space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="list-vertical">
        <h2 id="list-vertical" class="text-sm font-semibold">Vertical items with a meta block</h2>
        <x-ispa::list item-layout="vertical" aria-labelledby="list-vertical" data-testid="answers">
            @foreach ($answers as $item)
                <x-ispa::list-item>
                    <x-ispa::list-item-meta :title="$item['question']" :description="'Type: '.$item['type']" />
                    <div><strong>Answer:</strong> {{ $item['answer'] }}</div>
                    <div><strong>Score:</strong> {{ $item['score'] ?? '—' }}</div>
                    <x-slot:actions><button type="button" class="cursor-pointer text-primary-ink hover:underline">Mark</button></x-slot:actions>
                </x-ispa::list-item>
            @endforeach
        </x-ispa::list>
    </section>

    <section class="space-y-2" aria-labelledby="list-plain">
        <h2 id="list-plain" class="text-sm font-semibold">Horizontal, with an avatar and no lines</h2>
        <x-ispa::list :split="false" aria-labelledby="list-plain" data-testid="people">
            @foreach ($people as $item)
                <x-ispa::list-item>
                    <x-ispa::list-item-meta :title="$item['name']" :description="$item['note']">
                        <x-slot:avatar><x-ispa::avatar>{{ mb_substr($item['name'], 0, 1) }}</x-ispa::avatar></x-slot:avatar>
                    </x-ispa::list-item-meta>
                    <x-slot:extra><x-ispa::tag>{{ $item['note'] }}</x-ispa::tag></x-slot:extra>
                </x-ispa::list-item>
            @endforeach
        </x-ispa::list>
    </section>

    <section class="space-y-2" aria-labelledby="list-empty">
        <h2 id="list-empty" class="text-sm font-semibold">Without records</h2>
        <x-ispa::list data-testid="empty" />
    </section>
</div>
