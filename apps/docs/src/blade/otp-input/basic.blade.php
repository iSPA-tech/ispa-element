<div class="grid gap-8 p-6" x-data="{ done: '' }">
    <section class="grid gap-2">
        <h3 class="m-0 text-sm font-semibold text-ink">Six digits</h3>
        <x-ispa::otp-input x-on:ispa-otp-complete="done = $event.detail.value" />
        <p class="m-0 text-sm text-ink-muted" data-testid="done" x-text="done ? 'Code entered: ' + done : 'Waiting for the code'">Waiting for the code</p>
    </section>
    <section class="grid gap-2">
        <h3 class="m-0 text-sm font-semibold text-ink">Hidden as you type</h3>
        <x-ispa::otp-input model-value="4821" :masked="true" label="PIN" />
    </section>
    <section class="grid gap-2">
        <h3 class="m-0 text-sm font-semibold text-ink">Wrong code</h3>
        <x-ispa::otp-input model-value="123456" :invalid="true" />
        <p class="m-0 text-sm text-danger-ink">That code is not right. Check the message and try again.</p>
    </section>
</div>
