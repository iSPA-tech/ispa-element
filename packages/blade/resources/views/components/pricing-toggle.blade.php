{{-- Ported from Lucian UX/UI Prompt #056 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#056 --}}
{{--
  Port: the billing switch is the segmented component, the prices are count in odometer mode, and the element CSS
  is Tailwind 4 utilities on the element tokens.
  What it does: Plan picker with a monthly or yearly billing switch, prices that roll like an odometer, and the feature list of the chosen plan.
  How to use it: props plans, plan, cycle, currency, yearlyNote, name; slots action. `plans` is a list of
  ['name' => ..., 'hint' => ..., 'monthly' => ..., 'yearly' => ..., 'features' => [...], 'recommended' => true];
  both prices are per month. Alpine (`ispaPricingToggle`) dispatches `change` with { plan, cycle }, and `x-model`
  on the tag binds the plan index. The `action` slot can read `selected`, `plan`, `cycle` and `yearly`.
  Vue twin: i-pricing-toggle. Made for site pages: use it under data-motion="expressive".
--}}
@props([
    'plans' => [],
    'plan' => 0,
    'cycle' => 'monthly',
    'currency' => 'VND',
    'yearlyNote' => '',
    'name' => '',
])
@php
    $plans = array_values(array_map(fn ($item) => [
        'name' => (string) data_get($item, 'name', ''),
        'hint' => (string) data_get($item, 'hint', ''),
        'monthly' => data_get($item, 'monthly', 0) + 0,
        'yearly' => data_get($item, 'yearly', 0) + 0,
        'features' => array_values((array) data_get($item, 'features', [])),
        'recommended' => (bool) data_get($item, 'recommended', false),
    ], is_iterable($plans) ? [...$plans] : []));
    $plan = (int) $plan;
    $cycle = $cycle === 'yearly' ? 'yearly' : 'monthly';
    $yearly = $cycle === 'yearly';
    $name = $name ?: \IspaTech\Element\Blade\Support::id('plan');
    $format = ['style' => 'currency', 'currency' => (string) $currency, 'maximumFractionDigits' => 0];
    $check = \IspaTech\Element\Blade\Support::icon('check');
    $cycles = [
        ['label' => __('ispa-element::element.pricing.monthly'), 'value' => 'monthly'],
        ['label' => __('ispa-element::element.pricing.yearly'), 'value' => 'yearly'],
    ];
    $config = \IspaTech\Element\Blade\Js::from([
        'plans' => array_map(fn ($item) => ['name' => $item['name'], 'monthly' => $item['monthly'], 'yearly' => $item['yearly']], $plans),
        'plan' => $plan,
        'cycle' => $cycle,
    ]);
@endphp
<div {{ $attributes->class('i-pricing-toggle flex w-full max-w-sm flex-col gap-3.5')->merge(['x-data' => "ispaPricingToggle({$config})", 'x-modelable' => 'plan']) }}>
    <div class="flex flex-wrap items-center justify-center gap-2" data-part="cycle">
        <x-ispa::segmented :model-value="$cycle" :options="$cycles" :aria-label="__('ispa-element::element.pricing.cycle')" x-model="cycle" />
        @if (filled($yearlyNote))
            {{-- motion-reduce: the tokens clamp would still run the keyframes in one step; the tag simply stays still. --}}
            <span
                class="inline-flex h-[22px] origin-[20%_50%] items-center rounded-full bg-warning-soft px-2 text-xs font-bold whitespace-nowrap text-warning-ink motion-reduce:animate-none"
                data-part="note"
                x-bind:class="wiggle && 'animate-wiggle'"
                x-on:animationend="wiggle = false"
            >{{ $yearlyNote }}</span>
        @endif
    </div>

    <fieldset class="relative m-0 flex min-w-0 flex-col gap-2.5 border-0 p-0">
        <legend class="sr-only">{{ __('ispa-element::element.pricing.plans') }}</legend>
        {{-- A soft glow that slides to the chosen card. The card itself shows the selection at once, with its ring. --}}
        <span
            class="pointer-events-none absolute inset-x-0 top-0 z-1 h-(--h) origin-top translate-y-(--y) scale-y-(--sy) rounded-xl shadow-[0_18px_34px_-22px_var(--color-primary)] data-ready:transition-[translate,scale] duration-slow ease-spring motion-reduce:transition-none"
            aria-hidden="true"
            hidden
            data-part="highlight"
        ></span>
        @foreach ($plans as $index => $item)
            <label
                class="group relative flex min-h-[108px] cursor-pointer items-center gap-3 rounded-xl bg-surface px-[18px] py-4 text-left inset-ring inset-ring-border transition-shadow duration-base ease-standard has-checked:inset-ring-2 has-checked:inset-ring-primary has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus motion-reduce:transition-none"
                data-part="plan"
            >
                <input type="radio" class="pointer-events-none absolute opacity-0" name="{{ $name }}" value="{{ $index }}" @checked($index === $plan) x-model.number="plan" />
                <span
                    class="grid size-[22px] flex-none place-items-center rounded-full inset-ring-2 inset-ring-border-strong transition-shadow duration-base group-has-checked:inset-ring-primary motion-reduce:transition-none"
                    aria-hidden="true"
                >
                    <span class="size-2.5 scale-0 rounded-full bg-primary transition-transform duration-base ease-spring group-has-checked:scale-100 motion-reduce:transition-none"></span>
                </span>
                <span class="min-w-0 flex-1">
                    <b class="flex flex-wrap items-center gap-1.5 text-base font-bold">
                        <span>{{ $item['name'] }}</span>
                        @if ($item['recommended'])
                            <em class="inline-flex h-5 shrink-0 items-center rounded-md bg-primary-soft px-2 text-xs font-bold whitespace-nowrap text-primary-ink not-italic">{{ __('ispa-element::element.pricing.recommended') }}</em>
                        @endif
                    </b>
                    @if ($item['hint'] !== '')
                        <small class="mt-0.5 block text-xs font-medium text-ink-muted">{{ $item['hint'] }}</small>
                    @endif
                </span>
                <span class="shrink-0 text-right" data-part="price">
                    <span class="flex items-baseline justify-end text-2xl font-bold">
                        <x-ispa::count :value="$yearly ? $item['yearly'] : $item['monthly']" mode="odometer" duration="slow" :format="$format" x-ispa-count.odometer="price({{ $index }})" />
                    </span>
                    <small class="block text-xs font-medium text-ink-muted">{{ __('ispa-element::element.pricing.per_month') }}</small>
                    <small class="block text-xs font-medium whitespace-nowrap text-ink-muted" data-part="per-year" x-show="yearly" @if (! $yearly) style="display: none" @endif>{{ \IspaTech\Element\Blade\Support::formatNumber($item['yearly'] * 12, $format) }} {{ __('ispa-element::element.pricing.per_year') }}</small>
                </span>
            </label>
        @endforeach
    </fieldset>

    {{-- One list per plan, so a plan change shows a list that was hidden, which restarts its entrance. --}}
    <div aria-live="polite" data-part="features">
        @foreach ($plans as $index => $item)
            <ul class="group/features m-0 list-none px-1 pt-1" x-show="plan === {{ $index }}" x-bind:data-moved="moved" @if ($index !== $plan) style="display: none" @endif>
                @foreach ($item['features'] as $k => $feature)
                    <li class="flex min-h-[30px] items-center gap-2.5 text-sm font-medium text-ink-muted [animation-delay:calc(var(--i)*50ms)] group-data-moved/features:animate-slide-in motion-reduce:animate-none" style="--i: {{ $k }}">
                        @if ($check)
                            <svg class="cms-icon flex-none text-success" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="{{ $check }}" /></svg>
                        @endif
                        <span>{{ $feature }}</span>
                    </li>
                @endforeach
            </ul>
        @endforeach
    </div>

    @isset($action)
        <div data-part="action">{{ $action }}</div>
    @endisset
</div>
