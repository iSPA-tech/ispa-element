{{--
  What it does: A table that compares plans feature by feature, with a "differences only" switch and an optional seat calculator.
  How to use it: props plans (['id', 'name', 'price', 'priceLabel', 'period', 'description', 'highlight', 'seatPrice', 'ctaLabel', 'ctaHref']), features (['id', 'label', 'group']), values (values[featureId][planId] is true, false, or a text or number), differencesOnly, seats (null hides the calculator), currency, locale, label. Every row is written by the server; the script hides the equal rows when the switch is on.
  Footprint: fluid, min width 320px; the table scrolls sideways inside its own region.
  Vue twin: i-plan-compare.
--}}
@props([
    'plans' => [],
    'features' => [],
    'values' => [],
    'differencesOnly' => false,
    'seats' => null,
    'currency' => 'USD',
    'locale' => '',
    'label' => '',
])
@php
    use IspaTech\Element\Blade\Support;

    $planList = array_values(array_filter(Support::rows($plans), fn ($plan) => isset($plan['id']) && is_scalar($plan['id'])));
    $featureList = array_values(array_filter(Support::rows($features), fn ($feature) => isset($feature['id']) && is_scalar($feature['id'])));
    $table = is_array($values) ? $values : [];
    $tag = $locale !== '' ? $locale : Support::locale();
    $name = $label !== '' ? $label : __('ispa-element::element.plan_compare.label');
    $finite = fn ($n) => is_numeric($n) && is_finite((float) $n) ? 0 + $n : 0;
    // A whole price has no decimals, any other price has both: $29, $29.50.
    $money = fn ($n) => Support::formatNumber($n, ['style' => 'currency', 'currency' => (string) $currency, 'minimumFractionDigits' => fmod(round($n, 2), 1) === 0.0 ? 0 : 2, 'maximumFractionDigits' => 2], $tag);
    $hasPrice = fn ($plan) => array_key_exists('price', $plan) && $plan['price'] !== null && is_numeric($plan['price']);
    $count = $seats === null ? null : max(1, (int) $finite($seats));
    $cell = fn ($feature, $plan) => $table[$feature['id']][$plan['id']] ?? false;
    $same = function ($feature) use ($planList, $cell) {
        $first = null;
        foreach ($planList as $i => $plan) {
            $value = $cell($feature, $plan);
            if ($i === 0) { $first = $value; } elseif ($value !== $first) { return false; }
        }

        return true;
    };
    $sticky = 'sticky left-0 z-1 bg-surface';
    $columns = count($planList) + 1;
    $config = \IspaTech\Element\Blade\Js::from(['differencesOnly' => (bool) $differencesOnly, 'seats' => $count]);
@endphp
<div {{ $attributes->class('i-plan-compare grid grid-cols-[minmax(0,1fr)] gap-4 text-ink') }} x-data="ispaPlanCompare({{ $config }})" data-locale="{{ $tag }}" data-currency="{{ $currency }}">
    <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-sm">
        <label class="inline-flex cursor-pointer items-center gap-2">
            <input type="checkbox" class="size-4 rounded accent-primary" @checked($differencesOnly) x-on:change="setDifferences($event.target.checked)">
            {{ __('ispa-element::element.plan_compare.differences') }}
        </label>
@if ($count !== null)
        <label class="inline-flex items-center gap-2">
            {{ __('ispa-element::element.plan_compare.seats') }}
            <input type="number" min="1" step="1" inputmode="numeric" class="h-9 w-24 rounded-md bg-surface px-2 text-sm text-ink inset-ring inset-ring-border-strong focus-visible:outline-2 focus-visible:outline-focus" value="{{ $count }}" x-on:input="setSeats($event.target.value)">
        </label>
@endif
    </div>
    <div role="region" tabindex="0" aria-label="{{ $name }}" class="relative overflow-x-auto rounded-xl inset-ring inset-ring-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
        <table class="w-full min-w-[40rem] border-separate border-spacing-0 text-start text-sm">
            <thead>
                <tr>
                    <td class="{{ $sticky }} w-48 min-w-40 border-b border-border p-4"></td>
@foreach ($planList as $plan)
                    <th scope="col" class="min-w-36 border-b border-border p-4 text-start align-top font-normal {{ ! empty($plan['highlight']) ? 'bg-surface-sunken' : 'bg-surface' }}" @if (! empty($plan['highlight'])) data-highlight="true" @endif>
@if (! empty($plan['highlight']))
                        <p class="m-0 mb-1 inline-block rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-on-primary" data-part="badge">{{ __('ispa-element::element.plan_compare.recommended') }}</p>
@endif
                        <p class="m-0 text-base font-semibold">{{ $plan['name'] ?? '' }}</p>
                        <p class="m-0 mt-1" data-part="price"><span class="text-xl font-semibold tabular-nums">{{ $hasPrice($plan) ? $money($finite($plan['price'])) : ($plan['priceLabel'] ?? '') }}</span>@if (! empty($plan['period']) && $hasPrice($plan))<span class="text-ink-muted">{{ $plan['period'] }}</span>@endif</p>
@if (! empty($plan['description']))
                        <p class="m-0 mt-1 text-ink-muted">{{ $plan['description'] }}</p>
@endif
@if (! empty($plan['ctaLabel']) && Support::safeHref($plan['ctaHref'] ?? null))
                        <a href="{{ Support::safeHref($plan['ctaHref']) }}" class="mt-3 inline-block rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-on-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">{{ $plan['ctaLabel'] }}</a>
@endif
                    </th>
@endforeach
                </tr>
            </thead>
            <tbody>
@php $last = ''; @endphp
@foreach ($featureList as $feature)
@php $group = (string) ($feature['group'] ?? ''); @endphp
@if ($group !== '' && $group !== $last)
                <tr data-part="group">
                    <th scope="rowgroup" colspan="{{ $columns }}" class="border-b border-border bg-surface-sunken px-4 py-2 text-start text-xs font-semibold text-ink-muted">{{ $group }}</th>
                </tr>
@endif
@php $last = $group; @endphp
                <tr data-part="row" @if ($group === '') data-ungrouped="true" @endif data-same="{{ count($planList) > 1 && $same($feature) ? 'true' : 'false' }}">
                    <th scope="row" class="{{ $sticky }} border-b border-border px-4 py-3 text-start font-normal text-ink">{{ $feature['label'] ?? '' }}</th>
@foreach ($planList as $plan)
@php $value = $cell($feature, $plan); @endphp
                    <td class="border-b border-border px-4 py-3 {{ ! empty($plan['highlight']) ? 'bg-surface-sunken' : '' }}">
@if (is_string($value) || is_int($value) || is_float($value))
                        {{ $value }}
@elseif ($value === true)
                        <svg class="size-5 text-success" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clip-rule="evenodd" /></svg>
                        <span class="sr-only">{{ __('ispa-element::element.plan_compare.included') }}</span>
@else
                        <span class="text-ink-faint" aria-hidden="true">—</span>
                        <span class="sr-only">{{ __('ispa-element::element.plan_compare.not_included') }}</span>
@endif
                    </td>
@endforeach
                </tr>
@endforeach
            </tbody>
@if ($count !== null)
            <tfoot>
                <tr>
                    <th scope="row" class="{{ $sticky }} px-4 py-3 text-start font-semibold">{{ __('ispa-element::element.plan_compare.total') }}</th>
@foreach ($planList as $plan)
                    <td class="px-4 py-3 font-semibold tabular-nums {{ ! empty($plan['highlight']) ? 'bg-surface-sunken' : '' }}" data-part="total" @if ($hasPrice($plan)) data-price="{{ $finite($plan['price']) }}" data-seat-price="{{ $finite($plan['seatPrice'] ?? 0) }}" @endif>{{ $hasPrice($plan) ? $money($finite($plan['price']) + $finite($plan['seatPrice'] ?? 0) * $count) : ($plan['priceLabel'] ?? '') }}</td>
@endforeach
                </tr>
            </tfoot>
@endif
        </table>
    </div>
</div>
