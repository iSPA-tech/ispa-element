<div class="max-w-xl space-y-6 p-6" x-data="{ due: '2026-12-14', birthday: '14/12/2026', workday: '2026-12-15', meeting: '2026-12-14 08:30:00', month: null, quarter: null, year: null, preset: null }">
    <section class="space-y-2" aria-labelledby="dp-dayjs">
        <h2 id="dp-dayjs" class="text-sm font-semibold">A string value</h2>
        <x-ispa::date-picker name="due" model-value="2026-12-14" x-model="due" aria-label="Due date" data-testid="due" />
        <p class="text-sm text-ink-muted" data-testid="due-value" x-text="'Due: ' + (due || '')">Due: 2026-12-14</p>
    </section>

    <section class="space-y-2" aria-labelledby="dp-string">
        <h2 id="dp-string" class="text-sm font-semibold">A string with valueFormat</h2>
        <x-ispa::date-picker name="birthday" model-value="14/12/2026" value-format="DD/MM/YYYY" format="DD/MM/YYYY" x-model="birthday" placeholder="dd/mm/yyyy" aria-label="Birthday" data-testid="birthday" />
        <p class="text-sm text-ink-muted" data-testid="birthday-value" x-text="'Birthday: ' + (birthday || '')">Birthday: 14/12/2026</p>
    </section>

    <section class="space-y-2" aria-labelledby="dp-disabled">
        <h2 id="dp-disabled" class="text-sm font-semibold">Weekends and early days are disabled</h2>
        {{-- Blade cannot pass a function: the weekends of the month are a list, and `min` closes the days before the 10th. --}}
        <x-ispa::date-picker name="workday" model-value="2026-12-15" x-model="workday" min="2026-12-10" :disabled-dates="['2026-12-12', '2026-12-13', '2026-12-19', '2026-12-20', '2026-12-26', '2026-12-27']" aria-label="Working day" data-testid="workday" />
        <p class="text-sm text-ink-muted" data-testid="workday-value" x-text="'Working day: ' + (workday || '')">Working day: 2026-12-15</p>
    </section>

    <section class="space-y-2" aria-labelledby="dp-time">
        <h2 id="dp-time" class="text-sm font-semibold">With a time, and presets</h2>
        <x-ispa::date-picker name="meeting" model-value="2026-12-14 08:30:00" show-time x-model="meeting" aria-label="Meeting" class="w-64" data-testid="meeting" />
        <p class="text-sm text-ink-muted" data-testid="meeting-value" x-text="'Meeting: ' + (meeting || '').slice(0, 16)">Meeting: 2026-12-14 08:30</p>
        <x-ispa::date-picker name="holiday" x-model="preset" :presets="[['label' => 'Christmas', 'value' => '2026-12-25'], ['label' => 'New Year', 'value' => '2027-01-01']]" placeholder="Pick a holiday" aria-label="Holiday" data-testid="holiday" />
        <p class="text-sm text-ink-muted" data-testid="holiday-value" x-text="'Holiday: ' + (preset || '')">Holiday: </p>
    </section>

    <section class="space-y-2" aria-labelledby="dp-picker">
        <h2 id="dp-picker" class="text-sm font-semibold">Month, quarter and year</h2>
        <div class="flex flex-wrap gap-2">
            <x-ispa::date-picker name="month" picker="month" value-format="YYYY-MM" x-model="month" placeholder="Month" aria-label="Month" class="w-40" data-testid="month" />
            <x-ispa::date-picker name="quarter" picker="quarter" value-format="YYYY-[Q]Q" x-model="quarter" placeholder="Quarter" aria-label="Quarter" class="w-40" data-testid="quarter" />
            <x-ispa::date-picker name="year" picker="year" value-format="YYYY" x-model="year" placeholder="Year" aria-label="Year" class="w-40" data-testid="year" />
        </div>
        <p class="text-sm text-ink-muted" data-testid="month-value" x-text="'Month: ' + (month || '')">Month: </p>
    </section>

    <section class="space-y-2" aria-labelledby="dp-states">
        <h2 id="dp-states" class="text-sm font-semibold">States</h2>
        <div class="flex flex-wrap gap-2">
            <x-ispa::date-picker model-value="2026-12-14" disabled aria-label="Disabled" class="w-40" />
            <x-ispa::date-picker status="error" placeholder="With an error" aria-label="With an error" class="w-40" />
        </div>
    </section>

    <section class="space-y-2" aria-labelledby="dp-sizes">
        <h2 id="dp-sizes" class="text-sm font-semibold">Sizes, level with an input and a button</h2>
        @foreach (['xs', 'sm', 'base', 'md', 'lg'] as $size)
            <div class="flex items-center gap-2" data-row="{{ $size }}">
                <x-ispa::date-picker :size="$size" aria-label="Date {{ $size }}" class="w-40" />
                <x-ispa::input :model-value="$size" :size="$size" aria-label="Input {{ $size }}" class="w-28" />
                <x-ispa::button :size="$size">Save</x-ispa::button>
            </div>
        @endforeach
    </section>
</div>
