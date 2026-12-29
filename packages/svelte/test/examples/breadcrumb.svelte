<script lang="ts">
  import { IBreadcrumb } from '@ispa-tech/element-svelte'

  const items = [{ label: 'Home', href: '/' }, { label: 'Products', href: '/products' }, { label: 'Desk lamp' }]
</script>

<IBreadcrumb {items} />
