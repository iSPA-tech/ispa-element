{{-- A rate is a radio group drawn as stars: the page reads the chosen score from the change event. --}}
<div class="max-w-xl space-y-6 p-6" x-data="{ score: 3, half: 2.5 }">
    <section class="space-y-2" aria-labelledby="rate-input">
        <h2 id="rate-input" class="text-sm font-semibold">Give a score</h2>
        <x-ispa::rate name="score" :model-value="3" aria-labelledby="rate-input" class="text-xl" data-testid="score" x-on:change="score = Number($event.target.value)" />
        <p class="text-sm text-ink-muted" data-testid="score-value" x-text="`Score: ${score}`">Score: 3</p>
    </section>

    <section class="space-y-2" aria-labelledby="rate-half">
        <h2 id="rate-half" class="text-sm font-semibold">Half stars, and no clearing</h2>
        <x-ispa::rate name="half" :model-value="2.5" allow-half :allow-clear="false" aria-labelledby="rate-half" class="text-xl" data-testid="half" x-on:change="half = Number($event.target.value)" />
        <p class="text-sm text-ink-muted" data-testid="half-value" x-text="`Half: ${half}`">Half: 2.5</p>
    </section>

    <section class="space-y-2" aria-labelledby="rate-read">
        <h2 id="rate-read" class="text-sm font-semibold">Read only, at three sizes</h2>
        <div class="flex flex-wrap items-center gap-4" data-testid="read">
            <x-ispa::rate :model-value="4.5" disabled allow-half class="text-base" />
            <x-ispa::rate :model-value="3" disabled class="text-sm" />
            <x-ispa::rate :model-value="1" disabled :count="3" class="text-xs" />
        </div>
    </section>
</div>
