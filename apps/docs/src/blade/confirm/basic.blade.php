<div class="space-y-4 p-6" x-data="{ posts: 3, log: 'Nothing yet' }">
    <p class="max-w-prose text-sm text-ink-muted">
        A confirmation is a modal dialog: the focus starts on OK, or on Cancel for a destructive action, Escape cancels, and the focus returns to the button that opened it.
    </p>
    <div class="flex flex-wrap gap-2">
        <x-ispa::button variant="danger" x-on:click="$ispaConfirm({ title: 'Delete this post?', content: 'The post and its comments are removed. This cannot be undone.', okText: 'Delete', cancelText: 'Keep it', danger: true }).then((ok) => { if (ok) posts -= 1; log = ok ? 'Deleted' : 'Kept' })">Delete a post</x-ispa::button>
        <x-ispa::button x-on:click="$ispaConfirm({ title: 'Leave this page?' }).then((ok) => log = ok ? 'Left' : 'Stayed')">Leave the page</x-ispa::button>
    </div>
    <form method="post" action="/posts/3/delete" x-on:submit.prevent="posts -= 1; log = 'Form deleted'">
        <x-ispa::button native-type="submit" variant="danger" x-ispa-confirm.danger="'Delete this post for good?'">Delete with a form</x-ispa::button>
    </form>
    <p class="text-sm text-ink-muted" data-testid="posts" x-text="`Posts: ${posts}`">Posts: 3</p>
    <p class="text-sm text-ink-muted" data-testid="log" x-text="`Last answer: ${log}`">Last answer: Nothing yet</p>
</div>
