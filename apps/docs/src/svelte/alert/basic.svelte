<script lang="ts">
  import { IAlert, IButton } from '@ispa-tech/element-svelte'

  const variants = [
    { variant: 'default', text: 'Maintenance is planned for Sunday at 02:00.' },
    { variant: 'info', text: 'A new version of the editor is available.' },
    { variant: 'success', text: 'Your changes are saved.' },
    { variant: 'warning', text: 'Your plan reaches its storage limit in 3 days.' },
    { variant: 'danger', text: 'The payment failed. Update the card to keep the site online.' },
  ]
  let shown = $state(true)
</script>

<div class="max-w-2xl space-y-6 p-6">
  <section aria-labelledby="alert-variants">
    <h2 id="alert-variants" class="mb-2 text-sm font-semibold">Variants</h2>
    {#each variants as { variant, text } (variant)}<IAlert {variant}>{text}</IAlert>{/each}
  </section>
  <section aria-labelledby="alert-title">
    <h2 id="alert-title" class="mb-2 text-sm font-semibold">Title and accent</h2>
    <IAlert variant="danger" accent title="You do not have permission to open this page">
      Ask an administrator for the "Manage users" permission, then
      <a class="font-medium underline" href="/?example=button/variants">go back to the dashboard</a>.
    </IAlert>
    <IAlert variant="warning" accent>An accent alert without a title.</IAlert>
  </section>
  <section aria-labelledby="alert-dismiss">
    <h2 id="alert-dismiss" class="mb-2 text-sm font-semibold">Dismissible</h2>
    <IAlert variant="success" title="Password changed" dismissible bind:open={shown}>Use the new password the next time you sign in.</IAlert>
    <IButton size="sm" hidden={shown} onclick={() => (shown = true)}>Show the message again</IButton>
  </section>
</div>
