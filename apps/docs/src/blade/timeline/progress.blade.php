<div class="p-6">
    <p class="max-w-prose text-sm text-ink-muted">
        With progress the line fills and each item lights up as it passes the middle of the screen. Scroll down to see it. Without the motion switch, with reduced motion, or without JavaScript every item is lit and the line is full.
    </p>
    <div class="h-[70vh]" aria-hidden="true"></div>
    <x-ispa::timeline progress aria-label="Project steps" data-testid="timeline">
        <x-ispa::timeline-item><h3 class="font-semibold">Kick-off</h3><p class="pb-24 text-ink-muted">We agree on the goal and the people involved.</p></x-ispa::timeline-item>
        <x-ispa::timeline-item><h3 class="font-semibold">Design</h3><p class="pb-24 text-ink-muted">Pages and flows are drawn and reviewed.</p></x-ispa::timeline-item>
        <x-ispa::timeline-item><h3 class="font-semibold">Build</h3><p class="pb-24 text-ink-muted">The site is built and filled with content.</p></x-ispa::timeline-item>
        <x-ispa::timeline-item><h3 class="font-semibold">Launch</h3><p class="text-ink-muted">The site goes live and we watch it for a week.</p></x-ispa::timeline-item>
    </x-ispa::timeline>
    <div class="h-[40vh]" aria-hidden="true"></div>
</div>
