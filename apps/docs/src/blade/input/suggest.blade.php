<form class="max-w-sm space-y-6 p-6" x-data x-on:submit.prevent>
    <p class="text-sm text-ink-muted">Type a mail address with a typo, such as name@gmial.com, and leave the field. A line offers the corrected address. It is only a hint: the form still sends what you typed.</p>
    <label class="block space-y-1 text-sm">
        <span>Email</span>
        <x-ispa::input type="email" suggest placeholder="you@example.com" autocomplete="email" data-testid="email" />
    </label>
    <label class="block space-y-1 text-sm">
        <span>Work email (own list: company.vn)</span>
        <x-ispa::input type="email" suggest :suggest-domains="['company.vn']" data-testid="work" />
    </label>
    <x-ispa::button native-type="submit" variant="primary" size="base">Send</x-ispa::button>
</form>
