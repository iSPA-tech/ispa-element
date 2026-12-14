{{-- The suffix of a picker field: the clear button (Alpine shows it while the field has a value and the pointer is over it, in the place of the icon) and the icon. Shared by the four picker views. --}}
@php use IspaTech\Element\Blade\Support; @endphp
<span class="ml-auto flex size-4 shrink-0 items-center justify-center text-ink-faint" data-part="suffix">
    @if ($canClear)
        {{-- Not a tab stop, as in ant-design. It waits for Alpine: without it the button does nothing, so it stays hidden. --}}
        <button type="button" tabindex="-1" hidden class="hidden size-4 cursor-pointer items-center justify-center rounded-full group-hover/picker:flex hover:text-ink-muted" aria-label="{{ $clearLabel }}" data-part="clear">
            <svg class="size-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="{{ Support::CLOSE_ICON }}" /></svg>
        </button>
    @endif
    @if (filled($suffix ?? null))
        {{ $suffix }}
    @else
        <svg class="size-4 group-hover/picker:data-[clearable]:hidden" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-part="icon">
            @if ($icon === 'clock')
                <circle cx="10" cy="10" r="7.25" /><path d="M10 5.5V10l3 2" />
            @else
                <rect x="3" y="4.5" width="14" height="12.5" rx="2" /><path d="M3 8.5h14M7 3v3M13 3v3" />
            @endif
        </svg>
    @endif
</span>
