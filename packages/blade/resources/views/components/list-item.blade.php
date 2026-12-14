{{--
  What it does: One record of a list, with its content, and an optional block of actions or extra content at the end.
  How to use it: slots default, actions, extra. Put it inside `<x-ispa::list>`.
  Footprint: fluid, 12px of space above and below.
  Vue twin: i-list-item.
--}}
<li {{ $attributes->class('i-list-item flex items-center justify-between gap-4 border-border py-3 text-sm text-ink group-data-[layout=vertical]/list:flex-col group-data-[layout=vertical]/list:items-stretch group-data-[split=true]/list:border-b group-data-[split=true]/list:last:border-b-0') }}>
    <div class="flex min-w-0 flex-1 items-start justify-between gap-4" data-part="row">
        <div class="min-w-0 flex-1" data-part="content">{{ $slot }}</div>
        @isset($extra)
            <div class="shrink-0" data-part="extra">{{ $extra }}</div>
        @endisset
    </div>
    @isset($actions)
        <div class="flex shrink-0 gap-4 text-ink-muted group-data-[layout=vertical]/list:mt-1" data-part="actions">{{ $actions }}</div>
    @endisset
</li>
