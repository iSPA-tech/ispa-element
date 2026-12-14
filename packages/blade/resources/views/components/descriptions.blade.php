{{--
  What it does: Read-only list of labels and values, laid out in a grid of columns.
  How to use it: props column, bordered, size; slots default (`<x-ispa::descriptions-item>`s).
  `column` is a number, which draws the same `<table>` as i-descriptions, or a map of screen name (xs, sm, md, lg, xl, xxl)
  to a number, `['xs' => 1, 'sm' => 2, 'md' => 3]`, which draws a `<dl>` in a CSS grid. Both lay the pairs out on the server
  by the ant-design rule: a pair that does not fit starts a new row, the last pair of a row fills it.
  Footprint: fluid, bordered cell padding 16px 24px (12px 24px middle, 8px 16px small); plain item gap 16px (12px, 8px); 14px text; 8px radius.
  Vue twin: i-descriptions.
--}}
@props([
    'column' => ['xxl' => 3, 'xl' => 3, 'lg' => 3, 'md' => 3, 'sm' => 2, 'xs' => 1],
    'bordered' => false,
    'size' => 'default',
])
@php
    // The items are already rendered into the slot as markers; read them back in order.
    $pairs = \IspaTech\Element\Blade\Support::readPairs((string) $slot);

    $size = in_array($size, ['default', 'middle', 'small'], true) ? $size : 'default';
    // Literal class names so the Tailwind scanner finds them.
    $cell = ['default' => 'px-6 py-4', 'middle' => 'px-6 py-3', 'small' => 'px-4 py-2'][$size];
    $gap = ['default' => 'pb-4', 'middle' => 'pb-3', 'small' => 'pb-2'][$size];
@endphp
@if (is_numeric($column))
    @php
        $rows = \IspaTech\Element\Blade\Support::descriptionRows($pairs, max(1, (int) $column));
    @endphp
    <div {{ $attributes->class(['i-descriptions overflow-x-auto text-sm text-ink', 'rounded-lg border border-border' => $bordered]) }}>
        <table @class(['w-full', 'border-collapse' => $bordered, 'table-fixed' => ! $bordered])>
            <tbody>
                @foreach ($rows as $row)
                    <tr @class(['border-b border-border last:border-b-0' => $bordered])>
                        @foreach ($row as ['pair' => $pair, 'span' => $span])
                            @if ($bordered)
                                <th scope="row" class="border-e border-border bg-surface-sunken text-start font-normal text-ink {{ $cell }}" data-part="label">{!! $pair['label'] !!}</th>
                                <td colspan="{{ $span * 2 - 1 }}" class="border-e border-border break-words last:border-e-0 {{ $cell }}" data-part="content">{!! $pair['content'] !!}</td>
                            @else
                                <td colspan="{{ $span }}" class="align-top {{ $gap }}">
                                    <div class="flex">
                                        @if ($pair['label'] !== null)
                                            <span class="shrink-0 text-ink after:relative after:ms-0.5 after:me-2 after:content-[':']" data-part="label">{!! $pair['label'] !!}</span>
                                        @endif
                                        <span class="min-w-0 flex-1 break-words" data-part="content">{!! $pair['content'] !!}</span>
                                    </div>
                                </td>
                            @endif
                        @endforeach
                    </tr>
                @endforeach
            </tbody>
        </table>
    </div>
@else
    @php
        $screens = ['xs', 'sm', 'md', 'lg', 'xl', 'xxl'];
        $map = (array) $column;
        $grids = [
            'xs' => [1 => 'grid-cols-1', 2 => 'grid-cols-2', 3 => 'grid-cols-3', 4 => 'grid-cols-4', 5 => 'grid-cols-5', 6 => 'grid-cols-6'],
            'sm' => [1 => 'sm:grid-cols-1', 2 => 'sm:grid-cols-2', 3 => 'sm:grid-cols-3', 4 => 'sm:grid-cols-4', 5 => 'sm:grid-cols-5', 6 => 'sm:grid-cols-6'],
            'md' => [1 => 'md:grid-cols-1', 2 => 'md:grid-cols-2', 3 => 'md:grid-cols-3', 4 => 'md:grid-cols-4', 5 => 'md:grid-cols-5', 6 => 'md:grid-cols-6'],
            'lg' => [1 => 'lg:grid-cols-1', 2 => 'lg:grid-cols-2', 3 => 'lg:grid-cols-3', 4 => 'lg:grid-cols-4', 5 => 'lg:grid-cols-5', 6 => 'lg:grid-cols-6'],
            'xl' => [1 => 'xl:grid-cols-1', 2 => 'xl:grid-cols-2', 3 => 'xl:grid-cols-3', 4 => 'xl:grid-cols-4', 5 => 'xl:grid-cols-5', 6 => 'xl:grid-cols-6'],
            'xxl' => [1 => '2xl:grid-cols-1', 2 => '2xl:grid-cols-2', 3 => '2xl:grid-cols-3', 4 => '2xl:grid-cols-4', 5 => '2xl:grid-cols-5', 6 => '2xl:grid-cols-6'],
        ];
        $spans = [
            'xs' => [1 => 'col-span-1', 2 => 'col-span-2', 3 => 'col-span-3', 4 => 'col-span-4', 5 => 'col-span-5', 6 => 'col-span-6'],
            'sm' => [1 => 'sm:col-span-1', 2 => 'sm:col-span-2', 3 => 'sm:col-span-3', 4 => 'sm:col-span-4', 5 => 'sm:col-span-5', 6 => 'sm:col-span-6'],
            'md' => [1 => 'md:col-span-1', 2 => 'md:col-span-2', 3 => 'md:col-span-3', 4 => 'md:col-span-4', 5 => 'md:col-span-5', 6 => 'md:col-span-6'],
            'lg' => [1 => 'lg:col-span-1', 2 => 'lg:col-span-2', 3 => 'lg:col-span-3', 4 => 'lg:col-span-4', 5 => 'lg:col-span-5', 6 => 'lg:col-span-6'],
            'xl' => [1 => 'xl:col-span-1', 2 => 'xl:col-span-2', 3 => 'xl:col-span-3', 4 => 'xl:col-span-4', 5 => 'xl:col-span-5', 6 => 'xl:col-span-6'],
            'xxl' => [1 => '2xl:col-span-1', 2 => '2xl:col-span-2', 3 => '2xl:col-span-3', 4 => '2xl:col-span-4', 5 => '2xl:col-span-5', 6 => '2xl:col-span-6'],
        ];
        // Columns at each screen width: the value of the widest screen at or below it that has one (xs falls back to 3, as in Vue).
        $grid = [];
        $perItem = array_fill(0, count($pairs), []);
        $current = max(1, min(6, (int) ($map['xs'] ?? 3)));
        foreach ($screens as $screen) {
            $current = max(1, min(6, (int) ($map[$screen] ?? $current)));
            $grid[] = $grids[$screen][$current];
            $at = 0;
            foreach (\IspaTech\Element\Blade\Support::descriptionRows($pairs, $current) as $row) {
                foreach ($row as ['span' => $span]) {
                    $perItem[$at++][] = $spans[$screen][$span];
                }
            }
        }
    @endphp
    <dl {{ $attributes->class([
        'i-descriptions grid text-sm text-ink',
        implode(' ', $grid),
        'gap-px overflow-hidden rounded-lg border border-border bg-border' => $bordered,
    ]) }}>
        @foreach ($pairs as $i => $pair)
            <div class="flex min-w-0 {{ implode(' ', $perItem[$i]) }} {{ $bordered ? 'bg-surface' : $gap }}">
                @if ($pair['label'] !== null)
                    @if ($bordered)
                        <dt class="shrink-0 basis-36 max-w-[40%] border-e border-border bg-surface-sunken font-normal text-ink {{ $cell }}" data-part="label">{!! $pair['label'] !!}</dt>
                    @else
                        <dt class="shrink-0 text-ink after:relative after:ms-0.5 after:me-2 after:content-[':']" data-part="label">{!! $pair['label'] !!}</dt>
                    @endif
                @endif
                <dd class="m-0 min-w-0 flex-1 break-words {{ $bordered ? $cell : '' }}" data-part="content">{!! $pair['content'] !!}</dd>
            </div>
        @endforeach
    </dl>
@endif
