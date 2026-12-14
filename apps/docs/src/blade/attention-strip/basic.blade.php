@php
    // Routes are plain paths here because the docs page has no named routes; in an application they are route names.
    $all = [
        ['key' => 'posts_pending', 'route' => '/blade/button/basic.html', 'count' => 12, 'label' => 'Posts awaiting review'],
        ['key' => 'core_backup_problem', 'route' => '/blade/stat-tile/basic.html', 'count' => true, 'tone' => 'danger', 'label' => 'Backups failing', 'description' => 'The last successful backup is three days old.', 'action' => 'Check backups', 'primary' => true],
        ['key' => 'comments_pending', 'route' => '/blade/count/basic.html', 'count' => 4, 'label' => 'Comments awaiting review'],
        ['key' => 'orders_processing', 'route' => '/blade/stat-tile/basic.html', 'count' => 27, 'label' => 'Orders in progress', 'action' => 'Open orders'],
        // No label: the row falls back to the key in words until the application gives one.
        ['key' => 'tokens_never_expire', 'route' => '/blade/icon/basic.html', 'count' => 2],
        // A zero count is not shown.
        ['key' => 'contacts_unread', 'route' => '/blade/box/basic.html', 'count' => 0, 'label' => 'Unread contact messages'],
    ];
@endphp
<div class="space-y-4 p-6">
    <x-ispa::attention-strip :items="$all" />

    <section class="space-y-2" aria-labelledby="attention-max">
        <h2 id="attention-max" class="text-sm font-semibold">Capped at two rows with max</h2>
        <x-ispa::attention-strip :items="$all" :max="2" />
    </section>

    <section class="space-y-2" aria-labelledby="attention-none">
        <h2 id="attention-none" class="text-sm font-semibold">Nothing to handle</h2>
        <x-ispa::attention-strip :items="[]" />
        <p class="text-sm text-ink-muted">With no rows the panel is not rendered.</p>
    </section>
</div>
