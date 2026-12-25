<script lang="ts">
    import { Form } from '@inertiajs/svelte';
    import {
        IButton,
        ICheckbox,
        IDatePicker,
        IFormItem,
        IInput,
        IInputNumber,
        IModal,
        ISelect,
        ITextarea,
    } from '@ispa-tech/element-svelte';

    let open = $state(false);
    let placed = $state('');
    const cities = [
        { value: 'hue', label: 'Hue' },
        { value: 'hanoi', label: 'Hanoi' },
    ];

    // What an item shows when Laravel refuses a field.
    const error = (message?: string) => ({ status: message ? ('error' as const) : undefined, help: message ?? '' });
</script>

<Form
    action="/orders"
    method="post"
    onFlash={(flash) => {
        placed = String(flash.placed);
        open = true;
    }}
>
    {#snippet children({ errors, processing })}
        <IFormItem label="Name" for="name" required {...error(errors.name)}>
            <IInput id="name" name="name" aria-describedby="name-help" status={errors.name ? 'error' : undefined} />
        </IFormItem>
        <IFormItem label="City" for="city" {...error(errors.city)}>
            <ISelect
                id="city"
                name="city"
                class="w-full"
                showSearch
                allowClear
                placeholder="Choose a city"
                options={cities}
            />
        </IFormItem>
        <IFormItem label="Day" for="day" {...error(errors.day)}>
            <IDatePicker id="day" name="day" />
        </IFormItem>
        <IFormItem label="Guests" for="guests" {...error(errors.guests)}>
            <IInputNumber id="guests" name="guests" min={1} max={12} value={2} />
        </IFormItem>
        <IFormItem label="Note" for="note" {...error(errors.note)}>
            <ITextarea id="note" name="note" rows={3} />
        </IFormItem>
        <IFormItem>
            <ICheckbox name="news">Send me the news</ICheckbox>
        </IFormItem>
        <IButton type="submit" variant="primary" loading={processing}>Place the order</IButton>
    {/snippet}
</Form>
<IModal bind:open title="The order is placed">{placed}</IModal>
