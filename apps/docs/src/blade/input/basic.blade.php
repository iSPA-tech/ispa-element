<div class="max-w-xl space-y-6 p-6" x-data="{ searched: '' }">
    <section class="space-y-2" aria-labelledby="input-basic">
        <h2 id="input-basic" class="text-sm font-semibold">Text, with clear and count</h2>
        <x-ispa::input name="name" value="Amelia Carter" aria-label="Full name" allow-clear show-count :maxlength="60" data-testid="name" />
        <x-ispa::input type="email" name="email" placeholder="name@example.com" aria-label="Email" autocomplete="off" />
    </section>

    <section class="space-y-2" aria-labelledby="input-password">
        <h2 id="input-password" class="text-sm font-semibold">Password and search</h2>
        <x-ispa::input type="password" name="password" value="correct horse" aria-label="Password" autocomplete="new-password" data-testid="password" />
        <x-ispa::input type="search" name="keyword" allow-clear placeholder="Search posts" aria-label="Search posts" data-testid="search" x-on:search="searched = $event.detail" />
        <p class="text-sm text-ink-muted" data-testid="searched" x-text="`Searched: ${searched}`">Searched: </p>
    </section>

    <section class="space-y-2" aria-labelledby="input-addons">
        <h2 id="input-addons" class="text-sm font-semibold">Prefix, suffix and addons</h2>
        <x-ispa::input name="site" value="newschool" addon-before="https://" addon-after=".org" aria-label="Site address" />
        <x-ispa::input name="bio" value="Hi there 👋" aria-label="Short bio" show-count>
            <x-slot:prefix><x-ispa::icon icon="account-group" :size="16" aria-hidden="true" /></x-slot:prefix>
            <x-slot:suffix><span class="text-xs">optional</span></x-slot:suffix>
        </x-ispa::input>
    </section>

    <section class="space-y-2" aria-labelledby="input-states">
        <h2 id="input-states" class="text-sm font-semibold">States</h2>
        <x-ispa::input value="Cannot edit" disabled aria-label="Disabled" />
        <x-ispa::input value="Read only" readonly aria-label="Read only" />
        <x-ispa::input value="not-an-email" status="error" aria-label="With an error" aria-describedby="input-error" />
        <p id="input-error" class="text-xs text-danger-ink">Enter a valid email address.</p>
        <x-ispa::input value="Almost full" status="warning" aria-label="With a warning" />
    </section>

    <section class="space-y-2" aria-labelledby="input-sizes">
        <h2 id="input-sizes" class="text-sm font-semibold">Sizes, level with the buttons</h2>
        @foreach (['xs', 'sm', 'base', 'md', 'lg'] as $size)
            <div class="flex items-center gap-2" data-row="{{ $size }}">
                <x-ispa::input :value="$size" :size="$size" :aria-label="'Size '.$size" class="w-40" />
                <x-ispa::button :size="$size" variant="primary">Save</x-ispa::button>
            </div>
        @endforeach
    </section>
</div>
