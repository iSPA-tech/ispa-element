{{-- Whom to call: the parent or guardian when there is one, and the number. --}}
@props(['student'])
<span {{ $attributes->class('text-sm text-ink-muted') }}>
    @if ($student->contact) {{ $student->contact }}, @endif
    <a href="{{ $student->telephone() }}" class="whitespace-nowrap text-ink underline decoration-border-strong underline-offset-2 hover:decoration-current">{{ $student->phone }}</a>
</span>
