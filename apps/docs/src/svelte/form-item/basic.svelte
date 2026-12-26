<script lang="ts">
  import { IFormItem, IInput } from '@ispa-tech/element-svelte'
</script>

<div class="max-w-xl p-6">
  <h2 class="mb-4 text-sm font-semibold">Item states</h2>
  <form>
    <IFormItem for="item-a" label="Success"><IInput id="item-a" name="a" value="Paris" /></IFormItem>
    <IFormItem for="item-b" label="Warning" status="warning" help="This name is close to another parish.">
      <IInput id="item-b" name="b" status="warning" aria-describedby="item-b-help" />
    </IFormItem>
    <IFormItem for="item-c" label="Error" required status="error" help="Enter the city">
      <IInput id="item-c" name="c" required aria-invalid="true" aria-describedby="item-c-help" />
    </IFormItem>
    <IFormItem for="item-d" label="With extra" extra="Shown under the field.">
      <IInput id="item-d" name="d" value="Checking" aria-describedby="item-d-extra" />
    </IFormItem>
  </form>
</div>
