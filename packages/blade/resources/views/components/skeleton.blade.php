{{--
  What it does: Grey lines that stand in for text while it loads, replaced by the real content when it is ready.
  How to use it: props lines, avatar, loading, paragraph, title, rows, active; slots default (shown when `loading` is false).
  Vue twin: i-skeleton.
--}}
@props([
    'lines' => 3,
    'avatar' => false,
    'loading' => true,
    // The ant-design props: `paragraph` rows sit under a title line; `rows` has no title line; `active` changes nothing.
    'paragraph' => null,
    'title' => true,
    'rows' => null,
    'active' => true,
])
@php
    $paragraphRows = data_get($paragraph, 'rows');
    $asked = is_numeric($paragraphRows) ? $paragraphRows + ($title ? 1 : 0) : ($rows ?? $lines);
    $count = max(1, (int) $asked ?: 1);
    // The base colour is the border token: it shows on the page and on a surface in both themes. A lighter band
    // sweeps across it. motion-reduce: the endless sweep never settles under the tokens clamp, so it is switched
    // off, and the gradient is removed with it, which leaves a plain block and not a band frozen halfway.
    $shimmer = 'bg-border bg-linear-to-r from-transparent via-surface-sunken to-transparent bg-size-[200%_100%] bg-no-repeat animate-shimmer motion-reduce:animate-none motion-reduce:bg-none';
@endphp
@if ($loading)
<div {{ $attributes->class('i-skeleton flex items-start gap-3')->merge(['role' => 'status', 'aria-busy' => 'true']) }}>
    <span class="sr-only" data-part="label">{{ __('ispa-element::element.skeleton.loading') }}</span>
    @if ($avatar)
        <span class="size-10 shrink-0 rounded-full {{ $shimmer }}" aria-hidden="true" data-part="avatar"></span>
    @endif
    <span class="block min-w-0 flex-1 space-y-2.5 py-1" aria-hidden="true" data-part="blocks">
        @for ($n = 1; $n <= $count; $n++)
            <span class="block h-3 rounded-sm {{ $shimmer }} {{ $n === $count && $count > 1 ? 'w-3/5' : 'w-full' }}" data-part="line"></span>
        @endfor
    </span>
</div>
@else
{{ $slot }}
@endif
