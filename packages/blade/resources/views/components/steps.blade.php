{{--
  What it does: Row of numbered steps that shows how far a person is in a process, with the finished, current and coming steps told apart.
  How to use it: props current (zero based), items (`['title' =>, 'subTitle' =>, 'description' =>, 'status' =>]`), size, status (of the current step).
  Under 28rem the steps stack: the connector runs down from the icon instead of across.
  Footprint: fluid, 32px icons, 24px small.
  Vue twin: i-steps.
--}}
@props([
    'items' => [],
    'current' => 0,
    'size' => 'default',
    'status' => 'process',
])
@php
    $small = $size === 'small';
    $icons = [
        'wait' => 'bg-surface text-ink-faint inset-ring-border-strong',
        'process' => 'bg-primary text-on-primary inset-ring-primary',
        'finish' => 'bg-surface text-primary-ink inset-ring-primary-mark',
        'error' => 'bg-surface text-danger-ink inset-ring-danger-mark',
    ];
    $titles = ['wait' => 'text-ink-muted', 'process' => 'text-ink font-semibold', 'finish' => 'text-ink', 'error' => 'text-danger-ink'];
    $steps = collect($items)->values()->map(function ($item, $i) use ($current, $status) {
        $item = is_array($item) ? $item : ['title' => (string) $item];
        $item['status'] = $item['status'] ?? ($i < $current ? 'finish' : ($i === (int) $current ? $status : 'wait'));

        return $item;
    });
    $announce = fn (string $state) => match ($state) {
        'finish' => __('ispa-element::element.steps.finish'),
        'error' => __('ispa-element::element.steps.error'),
        default => '',
    };
@endphp
<div {{ $attributes->class('i-steps @container') }}>
    <ol role="list" class="m-0 flex list-none p-0 @max-[28rem]:flex-col">
        @foreach ($steps as $i => $item)
            @php($state = $item['status'])
            <li class="group/step relative flex min-w-0 flex-1 flex-col last:flex-none" data-status="{{ $state }}" @if ($state === 'process' || ($i === (int) $current && $state === 'error')) aria-current="step" @endif>
                <div class="flex items-center gap-2">
                    <span class="flex shrink-0 items-center justify-center rounded-full font-semibold inset-ring-1 tabular-nums {{ $small ? 'size-6 text-xs' : 'size-8 text-sm' }} {{ $icons[$state] ?? $icons['wait'] }}" data-part="icon">
                        @if ($state === 'finish')
                            <svg class="size-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10.5l4 4 8-9" /></svg>
                        @elseif ($state === 'error')
                            <svg class="size-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" /></svg>
                        @else
                            {{ $i + 1 }}
                        @endif
                    </span>
                    <span class="min-w-0 text-sm @max-[28rem]:flex-1 {{ $titles[$state] ?? $titles['wait'] }}" data-part="title-row">
                        @if ($announce($state) !== '')
                            <span class="sr-only">{{ $announce($state) }}</span>
                        @endif
                        <span data-part="title">{{ $item['title'] ?? '' }}</span>
                        @if (filled($item['subTitle'] ?? null))
                            <span class="ml-2 text-xs font-normal text-ink-faint" data-part="subtitle">{{ $item['subTitle'] }}</span>
                        @endif
                    </span>
                    <span class="mx-2 h-px min-w-6 flex-1 group-last/step:hidden @max-[28rem]:hidden {{ $state === 'finish' ? 'bg-primary-mark' : 'bg-border' }}" aria-hidden="true" data-part="connector"></span>
                </div>
                {{-- Stacked: the body is the connector down to the next icon, and holds the description. --}}
                <div class="text-xs text-ink-muted @min-[28rem]:empty:hidden @max-[28rem]:ml-[calc(var(--spacing)*4-0.5px)] @max-[28rem]:block @max-[28rem]:min-h-4 @max-[28rem]:border-l @max-[28rem]:pb-3 @max-[28rem]:pl-6 group-last/step:@max-[28rem]:border-transparent {{ $small ? 'ml-8' : 'ml-10' }} {{ $state === 'finish' ? '@max-[28rem]:border-primary-mark' : '@max-[28rem]:border-border' }}" data-part="description">{{ $item['description'] ?? '' }}</div>
            </li>
        @endforeach
    </ol>
</div>
