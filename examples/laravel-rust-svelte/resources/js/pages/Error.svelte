<script lang="ts">
    import { IResult } from '@ispa-tech/element-svelte';

    let { error }: { error: { status: number; message: string } } = $props();
</script>

<main class="p-6">
    <IResult title={String(error.status)} subTitle={error.message} />
</main>
