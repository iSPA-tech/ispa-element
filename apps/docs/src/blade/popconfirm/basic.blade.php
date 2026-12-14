<div class="space-y-6 p-6" x-data="{ log: 'Nothing yet' }">
    <section class="space-y-2" aria-labelledby="popconfirm-basic">
        <h2 id="popconfirm-basic" class="text-sm font-semibold">Confirm beside the button</h2>
        <p class="text-sm text-ink-muted">The focus moves to OK, so Enter confirms. Escape closes and returns the focus.</p>
        <ul class="space-y-2 pt-16">
            @foreach (['Featured', 'Liturgy', 'Youth'] as $tag)
                <li class="flex items-center gap-3" x-data="{ gone: false }" x-show="!gone">
                    <x-ispa::badge variant="primary">{{ $tag }}</x-ispa::badge>
                    <x-ispa::popconfirm
                        title="Delete the tag “{{ $tag }}”?"
                        description="Posts keep their other tags."
                        ok-text="Delete"
                        cancel-text="Keep"
                        ok-type="danger"
                        x-on:confirm="gone = true; log = 'Deleted {{ $tag }}'"
                        x-on:cancel="log = 'Kept {{ $tag }}'"
                    >
                        <x-ispa::button variant="danger" aria-label="Delete {{ $tag }}">Delete</x-ispa::button>
                    </x-ispa::popconfirm>
                </li>
            @endforeach
        </ul>
    </section>

    <section class="space-y-2" aria-labelledby="popconfirm-async">
        <h2 id="popconfirm-async" class="text-sm font-semibold">A promise keeps OK busy; disabled opens nothing</h2>
        <div class="flex flex-wrap gap-3">
            <x-ispa::popconfirm title="Rotate the gateway secret?" placement="bottomLeft" x-on:confirm="$event.detail.wait(new Promise((resolve) => setTimeout(resolve, 600)).then(() => (log = 'Secret rotated')))">
                <x-ispa::button>Rotate secret</x-ispa::button>
            </x-ispa::popconfirm>
            <x-ispa::popconfirm title="Never asked" :disabled="true">
                <x-ispa::button x-on:click="log = 'Ran without asking'">Run without asking</x-ispa::button>
            </x-ispa::popconfirm>
        </div>
        <p class="text-sm text-ink-muted" data-testid="log">Last answer: <span x-text="log">Nothing yet</span></p>
    </section>

    <section class="space-y-2" aria-labelledby="popconfirm-form">
        <h2 id="popconfirm-form" class="text-sm font-semibold">Inside a form</h2>
        <p class="text-sm text-ink-muted">The form is sent only after OK. Cancel and Escape send nothing.</p>
        <form method="post" action="#" class="flex items-center gap-3 pt-16" x-on:submit.prevent="log = 'Submitted ' + $event.submitter.value">
            <x-ispa::popconfirm title="Delete the account?" ok-text="Delete the account" ok-type="danger" placement="bottomLeft">
                <x-ispa::button native-type="submit" name="intent" value="delete" variant="danger">Delete the account</x-ispa::button>
            </x-ispa::popconfirm>
        </form>
    </section>
</div>
