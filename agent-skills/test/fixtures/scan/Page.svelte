<!-- A line with the word WRONG in a comment is wrong code; every other line is correct code. -->
<script lang="ts">
  import { IButton, IInput, IModal } from '@ispa-tech/element-svelte'
</script>

<IButton id="a" class="b" data-test="x" aria-label="Save" {disabled} onclick={go} />
<IButton {...rest} use:focus transition:fade on:click={go} />
<IInput bind:value={email} bind:this={input} name="email" />
<IModal bind:open title="Edit" {confirmLoading} onok={save} />
<IModal modelValue={open} /> <!-- WRONG -->
<IModal keyboard={false} /> <!-- WRONG -->
<IButton variant="primry" /> <!-- WRONG -->
<IButton loadingText="Saving" /> <!-- WRONG -->
<svelte:component this={which} variant="primry" /> <!-- WRONG: a component chosen at run time -->
<IModal size="lg" /> <!-- WRONG: the name of a native attribute -->
