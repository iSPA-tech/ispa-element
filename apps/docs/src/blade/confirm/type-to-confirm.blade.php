<div class="space-y-4 p-6" x-data="{ log: 'Nothing yet' }">
    <p class="max-w-prose text-sm text-ink-muted">
        For an action that cannot be undone, the dialog asks for a text first. OK stays disabled until the text matches, and Enter in the field does nothing before that.
    </p>
    <x-ispa::button variant="danger" x-on:click="$ispaConfirm({ title: 'Delete the site my-site?', content: 'Its pages and files are removed for good. This cannot be undone.', okText: 'Delete site', cancelText: 'Keep it', danger: true, confirmText: 'my-site' }).then((ok) => log = ok ? 'Deleted' : 'Kept')">Delete the site</x-ispa::button>
    <p class="text-sm text-ink-muted" data-testid="log" x-text="`Last answer: ${log}`">Last answer: Nothing yet</p>
</div>
