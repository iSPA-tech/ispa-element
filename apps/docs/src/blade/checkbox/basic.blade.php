@php
    $dayOptions = [
        ['label' => 'Monday', 'value' => 'mon'],
        ['label' => 'Tuesday', 'value' => 'tue'],
        ['label' => 'Wednesday', 'value' => 'wed'],
        ['label' => 'Sunday', 'value' => 'sun', 'disabled' => true],
    ];
@endphp
{{--
  The group is native: its boxes post as `days[]`. The page keeps the list in `days` from the group's change events,
  and an effect ticks the boxes when the select-all box changes the list.
--}}
<div
    class="max-w-xl space-y-6 p-6"
    x-data="{
        agree: false,
        days: ['mon', 'wed'],
        enabled: ['mon', 'tue', 'wed'],
        get all() { return this.enabled.every((day) => this.days.includes(day)) },
        get some() { return this.days.length > 0 && !this.all },
        toggleAll(event) { this.days = event.target.checked ? [...this.enabled] : [] },
    }"
>
    <section class="space-y-2" aria-labelledby="checkbox-single">
        <h2 id="checkbox-single" class="text-sm font-semibold">One box</h2>
        <x-ispa::checkbox name="agree" value="yes" data-testid="agree" x-model="agree">I agree to the terms</x-ispa::checkbox>
        <p class="text-sm text-ink-muted" data-testid="agree-state" x-text="`Agreed: ${agree}`">Agreed: false</p>
    </section>

    <section class="space-y-2" aria-labelledby="checkbox-group">
        <h2 id="checkbox-group" class="text-sm font-semibold">A group with select all</h2>
        <x-ispa::checkbox indeterminate data-testid="all" x-bind:checked="all" x-bind:aria-checked="some ? 'mixed' : null" x-effect="$el.indeterminate = some" x-on:change="toggleAll($event)">Every day</x-ispa::checkbox>
        <div>
            <x-ispa::checkbox-group
                name="days"
                :model-value="['mon', 'wed']"
                :options="$dayOptions"
                aria-labelledby="checkbox-group"
                x-on:change="days = [...$el.querySelectorAll('input:checked')].map((box) => box.value)"
                x-effect="$el.querySelectorAll('input').forEach((box) => { box.checked = days.includes(box.value) })"
            />
        </div>
        <p class="text-sm text-ink-muted" data-testid="days" x-text="`Days: ${days.join(', ')}`">Days: mon, wed</p>
    </section>

    <section class="space-y-2" aria-labelledby="checkbox-states">
        <h2 id="checkbox-states" class="text-sm font-semibold">States</h2>
        <div class="flex flex-wrap gap-4">
            <x-ispa::checkbox :model-value="true" disabled>Checked, disabled</x-ispa::checkbox>
            <x-ispa::checkbox :model-value="false" disabled>Disabled</x-ispa::checkbox>
            <x-ispa::checkbox :model-value="false" aria-label="No visible label" />
        </div>
    </section>
</div>
