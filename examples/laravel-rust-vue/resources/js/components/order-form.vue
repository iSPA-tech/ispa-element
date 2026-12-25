<script setup lang="ts">
import { useForm } from '@inertiajs/vue3';
import { ref } from 'vue';

const form = useForm({
    name: '',
    city: undefined as string | undefined,
    day: null as string | null,
    guests: 2,
    note: '',
    news: false,
});
const cities = [
    { value: 'hue', label: 'Hue' },
    { value: 'hanoi', label: 'Hanoi' },
];
const open = ref(false);
const placed = ref('');

// What an item shows when Laravel refuses a field.
const error = (message?: string) => (message ? { validateStatus: 'error', help: message } : {});

function send() {
    form.post('/orders', {
        onFlash(flash) {
            placed.value = String(flash.placed);
            open.value = true;
        },
    });
}
</script>

<template>
    <i-form :model="form" layout="vertical" @submit="send">
        <i-form-item label="Name" name="name" required v-bind="error(form.errors.name)">
            <i-input v-model="form.name" />
        </i-form-item>
        <i-form-item label="City" name="city" v-bind="error(form.errors.city)">
            <i-select v-model="form.city" show-search allow-clear placeholder="Choose a city" :options="cities" />
        </i-form-item>
        <i-form-item label="Day" name="day" v-bind="error(form.errors.day)">
            <i-date-picker v-model="form.day" value-format="YYYY-MM-DD" />
        </i-form-item>
        <i-form-item label="Guests" name="guests" v-bind="error(form.errors.guests)">
            <i-input-number v-model="form.guests" :min="1" :max="12" />
        </i-form-item>
        <i-form-item label="Note" name="note" v-bind="error(form.errors.note)">
            <i-textarea v-model="form.note" :rows="3" />
        </i-form-item>
        <i-form-item>
            <i-checkbox v-model="form.news">Send me the news</i-checkbox>
        </i-form-item>
        <i-button native-type="submit" variant="primary" :loading="form.processing">Place the order</i-button>
    </i-form>
    <i-modal v-model="open" title="The order is placed" @ok="open = false">{{ placed }}</i-modal>
</template>
