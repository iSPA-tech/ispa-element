{{-- The slider is a native range input. The page binds its value with `x-model` on the tag and hears the end of a move with `x-on:after-change`. --}}
<div class="max-w-xl space-y-6 p-6" x-data="{ answer: 3, volume: 40, finished: null }">
    <section class="space-y-2" aria-labelledby="sl-scale">
        <h2 id="sl-scale" class="text-sm font-semibold">A scale from 1 to 5</h2>
        <x-ispa::slider name="answer" :model-value="3" :min="1" :max="5" aria-labelledby="sl-scale" data-testid="scale" x-model="answer" />
        <p class="text-sm text-ink-muted" data-testid="scale-value" x-text="`Answer: ${answer}`">Answer: 3</p>
    </section>

    <section class="space-y-2" aria-labelledby="sl-volume">
        <h2 id="sl-volume" class="text-sm font-semibold">Steps of 10, and afterChange</h2>
        <x-ispa::slider name="volume" :model-value="40" :step="10" aria-labelledby="sl-volume" data-testid="volume" x-model="volume" x-on:after-change="finished = $event.detail" />
        <p class="text-sm text-ink-muted" data-testid="volume-value" x-text="`Volume: ${volume}`">Volume: 40</p>
        <p class="text-sm text-ink-muted" data-testid="volume-done" x-text="`Finished at: ${finished ?? ''}`">Finished at: </p>
    </section>

    <section class="space-y-2" aria-labelledby="sl-off">
        <h2 id="sl-off" class="text-sm font-semibold">Disabled</h2>
        <x-ispa::slider :model-value="70" disabled aria-labelledby="sl-off" data-testid="off" />
    </section>
</div>
