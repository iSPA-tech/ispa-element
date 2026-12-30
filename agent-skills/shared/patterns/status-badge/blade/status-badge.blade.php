{{-- One map from the status of one domain to a word and a colour. <x-status-badge :status="$user->status" /> --}}
@props(['status' => ''])
@php
    $badges = [
        'active' => ['label' => 'Active', 'color' => 'success'],
        'invited' => ['label' => 'Invited', 'color' => 'warning'],
        'blocked' => ['label' => 'Blocked', 'color' => 'error'],
    ];
    // The database may hold a status this view does not know yet.
    $badge = $badges[$status] ?? ['label' => $status !== '' ? $status : 'Unknown', 'color' => 'default'];
@endphp
<x-ispa::tag :color="$badge['color']" {{ $attributes }}>{{ $badge['label'] }}</x-ispa::tag>
