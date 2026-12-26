<div class="min-h-80 max-w-md space-y-6 p-6">
    <section class="space-y-2">
        <h2 class="text-lg font-semibold text-ink">Christmas Mass</h2>
        <p class="text-sm text-ink-muted">24 December, 23:30. St. Mary's Cathedral.</p>
        <x-ispa::add-to-calendar
            title="Christmas Mass"
            start="2026-12-24T23:30:00+07:00"
            location="St. Mary's Cathedral, 12 Church Street"
            description="You are warmly invited to Mass on Christmas Eve."
            url="https://example.com/christmas-mass"
            filename="christmas-mass.ics"
        />
    </section>
    <section class="space-y-2">
        <h2 class="text-lg font-semibold text-ink">Sunday Mass</h2>
        <p class="text-sm text-ink-muted">Every Sunday at 7:00 until the end of December.</p>
        <x-ispa::add-to-calendar title="Sunday Mass" start="2026-12-06T07:00:00+07:00" repeat="weekly" until="2026-12-27" label="Add the Sunday Mass" variant="primary" />
    </section>
    <section class="space-y-2">
        <h2 class="text-lg font-semibold text-ink">Parish retreat</h2>
        <p class="text-sm text-ink-muted">28 to 30 December, all day.</p>
        <x-ispa::add-to-calendar title="Parish retreat" start="2026-12-28" end="2026-12-30" location="Lakeside House" />
    </section>
</div>
