<script lang="ts">
  import { IQrCode } from '@ispa-tech/element-svelte'

  const docs = 'https://element.ispa.tech/components/qr-code'
  const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Ccircle cx='10' cy='10' r='8' fill='%23006f83'/%3E%3C/svg%3E"
</script>

<div class="flex flex-wrap items-start gap-8 p-6">
  <IQrCode value={docs} label="Link to the docs" download><a href={docs}>Link to the docs</a></IQrCode>
  <IQrCode value="Hello from the café" color="primary" {icon} size={200} label="Greeting">Hello from the café</IQrCode>
</div>
