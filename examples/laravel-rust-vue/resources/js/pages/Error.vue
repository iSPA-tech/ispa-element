<script setup lang="ts">
defineProps<{ error: { status: number; message: string } }>();
</script>

<template>
    <main class="p-6">
        <i-result :title="String(error.status)" :sub-title="error.message" />
    </main>
</template>
