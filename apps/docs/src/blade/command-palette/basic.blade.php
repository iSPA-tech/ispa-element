@php
    $items = [
        ['id' => 'home', 'label' => 'Home', 'group' => 'Go to'],
        ['id' => 'courses', 'label' => 'Courses', 'group' => 'Go to'],
        ['id' => 'resumes', 'label' => 'Résumés', 'group' => 'Go to', 'hint' => 'Hiring'],
        ['id' => 'reports', 'label' => 'Revenue report', 'group' => 'Go to'],
        ['id' => 'new-post', 'label' => 'Write a post', 'group' => 'Actions'],
        ['id' => 'upload', 'label' => 'Upload a file', 'group' => 'Actions'],
        ['id' => 'invite', 'label' => 'Invite a colleague', 'group' => 'Actions'],
        ['id' => 'export', 'label' => 'Export data', 'group' => 'Actions'],
        ['id' => 'profile', 'label' => 'My profile', 'group' => 'Account'],
        ['id' => 'billing', 'label' => 'Billing and invoices', 'group' => 'Account'],
        ['id' => 'lang', 'label' => 'Change language', 'group' => 'Account'],
        ['id' => 'logout', 'label' => 'Sign out', 'group' => 'Account'],
    ];
@endphp
<div class="grid gap-3 p-6" x-data="{ chosen: '' }">
    <p class="text-sm/6 text-ink-muted">Press Ctrl or Cmd with K, or use the button.</p>
    <div>
        <button type="button" class="rounded-md px-3 py-1.5 text-sm font-medium text-ink inset-ring inset-ring-border-strong" x-on:click="$dispatch('ispa-command-palette', { open: true })">Open the palette</button>
    </div>
    <p class="m-0 text-sm text-ink-muted" data-testid="chosen" x-text="chosen ? 'Chosen: ' + chosen : 'Nothing chosen yet'">Nothing chosen yet</p>
    <x-ispa::command-palette :items="$items" x-on:ispa-select="chosen = $event.detail.label" />
</div>
