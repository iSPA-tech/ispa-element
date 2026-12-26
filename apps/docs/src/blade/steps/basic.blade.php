@php
    $items = [['title' => 'Read the feedback'], ['title' => 'Check the data'], ['title' => 'Verify the sources'], ['title' => 'Write and apply'], ['title' => 'Close the feedback']];
    $detailed = [
        ['title' => 'Draft', 'description' => 'Write the text'],
        ['title' => 'Review', 'subTitle' => '2 days', 'description' => 'A second pair of eyes'],
        ['title' => 'Publish', 'description' => 'Goes live'],
    ];
@endphp
<div class="space-y-6 p-6">
    <section class="space-y-2" aria-labelledby="st-wide">
        <h2 id="st-wide" class="text-sm font-semibold">Across, when there is room</h2>
        <div class="w-[44rem] max-w-full" data-testid="wide">
            <x-ispa::steps :current="1" :items="$items" size="small" aria-labelledby="st-wide" />
        </div>
    </section>

    <section class="space-y-2" aria-labelledby="st-detail">
        <h2 id="st-detail" class="text-sm font-semibold">With sub titles, descriptions and a failed step</h2>
        <div class="w-[44rem] max-w-full" data-testid="detail">
            <x-ispa::steps :current="1" status="error" :items="$detailed" aria-labelledby="st-detail" />
        </div>
    </section>

    <section class="space-y-2" aria-labelledby="st-narrow">
        <h2 id="st-narrow" class="text-sm font-semibold">Stacked, when the steps are narrow</h2>
        <div class="w-72" data-testid="narrow">
            <x-ispa::steps :current="2" :items="$detailed" aria-labelledby="st-narrow" />
        </div>
    </section>
</div>
