<div class="space-y-4 p-6" x-data="{ posts: ['Spring offers', 'Welcome to the site'], remove(title) { this.posts = this.posts.filter((p) => p !== title); this.last = title; $ispaToast.success({ content: 'Post deleted', action: { label: 'Undo', event: 'post-undo' } }) }, last: null }" x-on:post-undo.window="posts = [...posts, last].sort(); last = null">
    <p class="max-w-prose text-sm text-ink-muted">A message can carry a button. Undo restores the post and closes the message. A message with a button stays for at least 10 seconds.</p>
    <ul class="space-y-2" data-testid="posts">
        <template x-for="post in posts" :key="post">
            <li class="flex items-center justify-between gap-3 rounded-lg border border-border p-3 text-sm">
                <span x-text="post"></span>
                <x-ispa::button size="sm" variant="danger" x-on:click="remove(post)"><span x-text="'Delete ' + post"></span></x-ispa::button>
            </li>
        </template>
    </ul>
</div>
